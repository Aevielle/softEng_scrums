import { listsAreEmpty } from '@/lib/settings/service';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight } from '@/lib/auth/rights';
import { makeStamp } from '@/lib/stamp';
import { ServiceError } from '@/lib/users/service';
import { SALES_RIGHTS, type SalesRightName } from './rights';
import { customerLabel, employeeLabel, type PickOption, type SaleRow } from './filter';
import { nextTransNo, validateSaleInput } from './form';

type Actor = { role: string };

// Columns of the sales table. is_deleted is the one true "deleted" flag (same as customers and employees):
// false = Active, true = Inactive. It never leaves the server; Admins get a derived Status instead.
const SELECT = 'transno, salesdate, custno, empno, stamp, is_deleted';

type DbSale = {
  transno: string;
  salesdate: string;
  custno: string;
  empno: string;
  stamp?: string | null;
  is_deleted?: boolean;
};

// Turns a Supabase error object into a normal Error, so the overlay shows the real code and message.
const asError = (e: { message?: string; code?: string; details?: string }) =>
  new Error(`[${e.code ?? '?'}] ${e.message ?? 'Database error'}${e.details ? ` (${e.details})` : ''}`);

// ---------------------------------------------------------------------------
// Names and totals
// ---------------------------------------------------------------------------

/** custno -> customer name. Deleted customers are included on purpose: an old sale still names its customer. */
async function customerNames(): Promise<Map<string, string>> {
  const { data, error } = await supabaseAdmin.from('customer').select('custno, custname');
  if (error) throw asError(error);
  return new Map((data ?? []).map((r) => [String(r.custno), String(r.custname ?? '')]));
}

/** empno -> "Maria Santos". Deleted employees are included for the same reason. */
async function employeeNames(): Promise<Map<string, string>> {
  const { data, error } = await supabaseAdmin.from('employee').select('empno, firstname, lastname');
  if (error) throw asError(error);
  return new Map(
    (data ?? []).map((r) => [String(r.empno), `${r.firstname ?? ''} ${r.lastname ?? ''}`.replace(/\s+/g, ' ').trim()])
  );
}

/**
 * transno -> total, read from Geliz's v_sales_totals (S4-DBA-01): the sum of the active lines at the price that
 * applied on the sales date, and 0.00 for a deleted sale or a sale without lines. The total is never stored
 * or typed anywhere in the app; this is the only place it comes from.
 */
async function totals(transno?: string): Promise<Map<string, number>> {
  let q = supabaseAdmin.from('v_sales_totals').select('transno, total_amount');
  if (transno) q = q.eq('transno', transno);
  const { data, error } = await q;
  if (error) throw asError(error);
  return new Map((data ?? []).map((r) => [String(r.transno), Number(r.total_amount ?? 0)]));
}

type Balance = { paid: number; balance: number };

/**
 * transno -> Paid and Balance, read from Geliz's v_sale_payment_balances (S4-DBA-02): Paid is the sum of the ACTIVE
 * payments and Balance is the sale total minus Paid. The view only holds active sales, so a deleted sale has no row
 * and reads 0 / 0. This is the same view the Payments dialog and the Customers list use, so the numbers agree.
 */
async function balances(transno?: string): Promise<Map<string, Balance>> {
  let q = supabaseAdmin.from('v_sale_payment_balances').select('transno, total_payments, balance');
  if (transno) q = q.eq('transno', transno);
  const { data, error } = await q;
  if (error) throw asError(error);
  return new Map(
    (data ?? []).map((r) => [String(r.transno), { paid: Number(r.total_payments ?? 0), balance: Number(r.balance ?? 0) }])
  );
}

/** Same shape the list uses: Admins get status + stamp, a User never does. */
function toRow(
  r: DbSale,
  actor: Actor,
  custs: Map<string, string>,
  emps: Map<string, string>,
  tot: Map<string, number>,
  bal: Map<string, Balance>
): SaleRow {
  const deleted = !!r.is_deleted;
  const base: SaleRow = {
    transno: r.transno,
    salesdate: r.salesdate ?? '',
    custno: r.custno ?? '',
    custname: custs.get(r.custno) ?? '',
    empno: r.empno ?? '',
    empname: emps.get(r.empno) ?? '',
    // A deleted sale always shows 0.00, even if the view were ever changed.
    total: deleted ? 0 : (tot.get(r.transno) ?? 0),
    paid: deleted ? 0 : (bal.get(r.transno)?.paid ?? 0),
    balance: deleted ? 0 : (bal.get(r.transno)?.balance ?? 0),
  };
  if (actor.role === 'user') return base;
  return { ...base, status: deleted ? 'Inactive' : 'Active', stamp: r.stamp ?? null };
}

async function oneRow(actor: Actor, r: DbSale): Promise<SaleRow> {
  const [custs, emps, tot, bal] = await Promise.all([customerNames(), employeeNames(), totals(r.transno), balances(r.transno)]);
  return toRow(r, actor, custs, emps, tot, bal);
}

// ---------------------------------------------------------------------------
// List
// ---------------------------------------------------------------------------

/**
 * What each role receives:
 *  - Admin / Superadmin: every sale, with Status and Stamp (deleted rows included, so the page can shade them).
 *  - User: Active sales only, and the Status / Stamp fields are not even selected.
 */
export async function listSales(actor: Actor): Promise<SaleRow[]> {
  if (await listsAreEmpty()) return []; // System Settings: "Demo: show empty lists"
  const isAdmin = actor.role !== 'user';

  let q = supabaseAdmin.from('sales').select(isAdmin ? SELECT : 'transno, salesdate, custno, empno');
  if (!isAdmin) q = q.eq('is_deleted', false);
  const { data, error } = await q.order('transno', { ascending: true });
  if (error) throw asError(error);

  const [custs, emps, tot, bal] = await Promise.all([customerNames(), employeeNames(), totals(), balances()]);
  return ((data ?? []) as unknown as DbSale[]).map((r) => toRow(r, actor, custs, emps, tot, bal));
}

/** The number the New Sale form shows (locked). The real number is picked again when the sale is saved. */
export async function peekNextTransNo(): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('sales')
    .select('transno')
    .order('transno', { ascending: false })
    .limit(200); // newest 200 numbers are plenty to find the highest, whatever style the numbers use
  if (error) throw asError(error);
  return nextTransNo((data ?? []).map((r) => String(r.transno)));
}

/** Drop-down contents: ACTIVE customers (from CUSTOMER) and ACTIVE employees (from EMPLOYEE), so a sale can only
 *  point at a record that exists (referential integrity in the screen as well as in the database). */
export async function listSaleOptions(): Promise<{ customers: PickOption[]; employees: PickOption[] }> {
  const [c, e] = await Promise.all([
    supabaseAdmin.from('customer').select('custno, custname').eq('is_deleted', false).order('custno', { ascending: true }),
    supabaseAdmin
      .from('employee')
      .select('empno, firstname, lastname')
      .eq('is_deleted', false)
      .order('empno', { ascending: true }),
  ]);
  if (c.error) throw asError(c.error);
  if (e.error) throw asError(e.error);

  return {
    customers: (c.data ?? []).map((r) => ({
      value: String(r.custno),
      label: customerLabel({ custno: String(r.custno), custname: String(r.custname ?? '') }),
    })),
    employees: (e.data ?? []).map((r) => ({
      value: String(r.empno),
      label: employeeLabel({
        empno: String(r.empno),
        empname: `${r.firstname ?? ''} ${r.lastname ?? ''}`.replace(/\s+/g, ' ').trim(),
      }),
    })),
  };
}

// ---------------------------------------------------------------------------
// Add / Edit. Both check the right on the server, validate again, and write the Stamp.
// ---------------------------------------------------------------------------

async function requireRight(actor: CurrentUser, rightName: SalesRightName) {
  if (!(await hasRight(actor, rightName))) {
    throw new ServiceError(403, 'FORBIDDEN', `You need the "${rightName}" right to do this.`, 'Not allowed');
  }
}

function checked(input: unknown) {
  const v = validateSaleInput((input && typeof input === 'object' ? input : {}) as Record<string, unknown>);
  if (!v.ok) throw new ServiceError(400, 'INVALID', v.error.message, v.error.title, v.error.fields);
  return v.value;
}

/** The customer must exist and be Active. (An edit may keep the customer it already has, even if deleted since.) */
async function checkCustomer(custno: string) {
  const { data, error } = await supabaseAdmin.from('customer').select('custno, is_deleted').eq('custno', custno).maybeSingle();
  if (error) throw asError(error);
  if (!data) throw new ServiceError(400, 'INVALID', 'That customer does not exist. Choose one from the list.', 'Wrong Value', ['custno']);
  if (data.is_deleted) throw new ServiceError(400, 'INVALID', 'That customer is Inactive. Choose an active customer.', 'Wrong Value', ['custno']);
}

/** Same for the salesperson. */
async function checkEmployee(empno: string) {
  const { data, error } = await supabaseAdmin.from('employee').select('empno, is_deleted').eq('empno', empno).maybeSingle();
  if (error) throw asError(error);
  if (!data) throw new ServiceError(400, 'INVALID', 'That employee does not exist. Choose one from the list.', 'Wrong Value', ['empno']);
  if (data.is_deleted) throw new ServiceError(400, 'INVALID', 'That employee is Inactive. Choose an active employee.', 'Wrong Value', ['empno']);
}

// Postgres errors the form can explain: 23503 = foreign key (customer / employee gone), 22007 / 22008 = bad date.
function dbProblem(e: { code?: string }) {
  if (e.code === '23503') return new ServiceError(400, 'INVALID', 'The customer or employee no longer exists. Refresh and choose again.', 'Wrong Value', ['custno', 'empno']);
  if (e.code === '22007' || e.code === '22008') return new ServiceError(400, 'INVALID', 'Enter a real sales date (YYYY-MM-DD).', 'Wrong Value', ['salesdate']);
  return null;
}

export async function createSale(actor: CurrentUser, input: unknown) {
  await requireRight(actor, SALES_RIGHTS.add);
  const value = checked(input);
  await checkCustomer(value.custno);
  await checkEmployee(value.empno);

  // The number is chosen here, never by the browser. If two people save at the same moment they can pick the
  // same number: the primary key refuses the second one (23505), so we read again and take the next number.
  for (let attempt = 0; attempt < 3; attempt++) {
    const transno = await peekNextTransNo();

    const { data, error } = await supabaseAdmin
      .from('sales')
      .insert({ transno, ...value, stamp: makeStamp('CREATED', actor.email), is_deleted: false })
      .select(SELECT)
      .single();

    // A brand-new sale has no lines yet, so its total is 0.00 until lines are added.
    if (!error) return { sale: await oneRow(actor, data as DbSale) };
    if (error.code !== '23505') throw dbProblem(error) ?? asError(error);
  }
  throw new ServiceError(409, 'CONFLICT', 'Someone else added a sale at the same time. Please save again.', 'Try again');
}

export async function updateSale(actor: CurrentUser, transno: string, input: unknown) {
  await requireRight(actor, SALES_RIGHTS.edit);
  const value = checked(input);

  const existing = await supabaseAdmin.from('sales').select(SELECT).eq('transno', transno).maybeSingle();
  if (existing.error) throw asError(existing.error);
  const cur = existing.data as DbSale | null;
  if (!cur) throw new ServiceError(404, 'NOT_FOUND', 'That sale no longer exists.', 'Not found');
  if (cur.is_deleted) throw new ServiceError(409, 'DELETED', 'This sale is deleted. Restore it before editing.', 'Cannot edit');

  if (value.custno !== cur.custno) await checkCustomer(value.custno);
  if (value.empno !== cur.empno) await checkEmployee(value.empno);

  // "Not deleted" is part of the UPDATE itself, so a sale deleted a second ago can never be edited.
  // The transaction number is only in the WHERE, never in the new values: it cannot be changed.
  const { data, error } = await supabaseAdmin
    .from('sales')
    .update({ ...value, stamp: makeStamp('EDITED', actor.email) })
    .eq('transno', transno)
    .eq('is_deleted', false)
    .select(SELECT);
  if (error) throw dbProblem(error) ?? asError(error);
  if (!data?.length) throw new ServiceError(409, 'DELETED', 'This sale is deleted. Restore it before editing.', 'Cannot edit');
  return { sale: await oneRow(actor, data[0] as DbSale) };
}

// ---------------------------------------------------------------------------
// Delete / Restore (S4-DEV-07). Soft delete only: the row stays, is_deleted flips and the Stamp says who and when.
// Geliz's rules (S4-DBA-05): a hard DELETE is blocked by trg_block_hard_delete(), and a soft delete is blocked by
// trg_check_children() while the sale still has ACTIVE lines or ACTIVE payments. The app checks the same thing first,
// so the person gets a clear message, and still handles the trigger's refusal in case something changed in between.
// ---------------------------------------------------------------------------

const DB_BLOCKED = 'P0001'; // raise_exception from the trigger

async function loadSale(actor: Actor, transno: string): Promise<DbSale> {
  const { data, error } = await supabaseAdmin.from('sales').select(SELECT).eq('transno', transno).maybeSingle();
  if (error) throw asError(error);
  // A User never sees deleted sales, so for a User a deleted sale is simply "not found".
  if (!data || (actor.role === 'user' && data.is_deleted)) {
    throw new ServiceError(404, 'NOT_FOUND', 'That sale no longer exists. Refresh the page.', 'Not found');
  }
  return data as DbSale;
}

/** Active lines and active payments of one sale. If a lookup fails we throw, so a failed check can never become a delete. */
async function activeChildren(transno: string): Promise<{ lines: number; payments: number }> {
  const [l, p] = await Promise.all([
    supabaseAdmin.from('salesdetail').select('prodcode', { count: 'exact', head: true }).eq('transno', transno).eq('is_deleted', false),
    supabaseAdmin.from('payment').select('orno', { count: 'exact', head: true }).eq('transno', transno).eq('is_deleted', false),
  ]);
  if (l.error) throw asError(l.error);
  if (p.error) throw asError(p.error);
  return { lines: l.count ?? 0, payments: p.count ?? 0 };
}

function hasChildren(transno: string, c: { lines: number; payments: number }) {
  const plural = (n: number, w: string) => `${n} active ${w}${n === 1 ? '' : 's'}`;
  if (c.payments > 0) {
    return new ServiceError(
      409,
      'HAS_PAYMENTS',
      `Cannot delete ${transno}: it has ${plural(c.payments, 'payment')}. A sale that has payments cannot be deleted.`,
      'Cannot delete'
    );
  }
  return new ServiceError(
    409,
    'HAS_LINES',
    `Cannot delete ${transno}: it still has ${plural(c.lines, 'line')}. Delete its lines in Sale Details first.`,
    'Cannot delete'
  );
}

const alreadyDeleted = (transno: string) => new ServiceError(409, 'DELETED', `Sale ${transno} is already deleted.`, 'Already deleted');

export async function deleteSale(actor: CurrentUser, transno: string) {
  await requireRight(actor, SALES_RIGHTS.del);

  const cur = await loadSale(actor, transno);
  if (cur.is_deleted) throw alreadyDeleted(transno);

  const kids = await activeChildren(transno);
  if (kids.lines > 0 || kids.payments > 0) throw hasChildren(transno, kids);

  // "Not deleted" is part of the UPDATE itself, so two people deleting at once cannot overwrite each other's Stamp.
  const { data, error } = await supabaseAdmin
    .from('sales')
    .update({ stamp: makeStamp('DELETED', actor.email), is_deleted: true })
    .eq('transno', transno)
    .eq('is_deleted', false)
    .select(SELECT);
  if (error) {
    // A line or payment was added after the check above: trg_check_children() refused. Give the same clear message.
    if (error.code === DB_BLOCKED) {
      const now = await activeChildren(transno);
      if (now.lines > 0 || now.payments > 0) throw hasChildren(transno, now);
      throw new ServiceError(409, 'BLOCKED', error.message || 'The database refused this delete.', 'Cannot delete');
    }
    throw asError(error);
  }
  if (!data?.length) throw alreadyDeleted(transno);
  return { sale: await oneRow(actor, data[0] as DbSale) };
}

/** Restore: Admin and Superadmin only (a User is refused whatever rights they hold). */
export async function restoreSale(actor: CurrentUser, transno: string) {
  if (actor.role === 'user') {
    throw new ServiceError(403, 'FORBIDDEN', 'Only an Admin or Superadmin can restore a sale.', 'Not allowed');
  }

  const cur = await loadSale(actor, transno);
  if (!cur.is_deleted) throw new ServiceError(409, 'ACTIVE', `Sale ${transno} is already active.`, 'Already active');

  // A customer or salesperson cannot be deleted while they have active sales, so an active sale must never point at a
  // deleted one. If either was deleted after this sale, restore them first.
  const [c, e] = await Promise.all([
    supabaseAdmin.from('customer').select('custno, is_deleted').eq('custno', cur.custno).maybeSingle(),
    supabaseAdmin.from('employee').select('empno, is_deleted').eq('empno', cur.empno).maybeSingle(),
  ]);
  if (c.error) throw asError(c.error);
  if (e.error) throw asError(e.error);
  if (!c.data || c.data.is_deleted) {
    throw new ServiceError(409, 'CUSTOMER_INACTIVE', `Cannot restore ${transno}: customer ${cur.custno} is Inactive. Restore the customer first.`, 'Cannot restore');
  }
  if (!e.data || e.data.is_deleted) {
    throw new ServiceError(409, 'EMPLOYEE_INACTIVE', `Cannot restore ${transno}: employee ${cur.empno} is Inactive. Restore the employee first.`, 'Cannot restore');
  }

  // Same shape as everywhere else: the Stamp after a restore reads EDITED <who> <when>.
  const { data, error } = await supabaseAdmin
    .from('sales')
    .update({ stamp: makeStamp('EDITED', actor.email), is_deleted: false })
    .eq('transno', transno)
    .eq('is_deleted', true)
    .select(SELECT);
  if (error) {
    if (error.code === DB_BLOCKED) throw new ServiceError(409, 'BLOCKED', error.message || 'The database refused this restore.', 'Cannot restore');
    throw asError(error);
  }
  if (!data?.length) throw new ServiceError(409, 'ACTIVE', `Sale ${transno} is already active.`, 'Already active');
  return { sale: await oneRow(actor, data[0] as DbSale) };
}