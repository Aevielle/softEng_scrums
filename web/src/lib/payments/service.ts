import { supabaseAdmin } from '@/lib/supabase/admin';
import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight } from '@/lib/auth/rights';
import { makeStamp } from '@/lib/stamp';
import { ServiceError } from '@/lib/users/service';
import { formatTotal } from '@/lib/sales/filter';
import { PAYMENT_RIGHTS } from './rights';
import { toCents, type PaymentRow, type PaymentSummary, type SaleHead } from './filter';
import { OR_MAX, nextOrNo, validatePaymentInput } from './form';

type Actor = { role: string };

// Columns of the payment table (one row per official receipt).
// ASSUMPTION: payment has orno (the OR number, unique), transno, paydate, amount, stamp and is_deleted.
// transno, amount and is_deleted are confirmed by Geliz's S4-DBA-02 views; orno, paydate and stamp are named the
// same way as the other tables (salesdate, prodcode, stamp). If a name differs, change it here only.
// No SQL file is added in this ticket.
const SELECT = 'orno, transno, paydate, amount, stamp, is_deleted';
const USER_SELECT = 'orno, transno, paydate, amount';

type DbPayment = {
  orno: string;
  transno: string;
  paydate: string;
  amount: number | string;
  stamp?: string | null;
  is_deleted?: boolean;
};
type DbSale = { transno: string; salesdate: string; custno: string; is_deleted: boolean };

// Turns a Supabase error object into a normal Error, so the overlay shows the real code and message.
const asError = (e: { message?: string; code?: string; details?: string }) =>
  new Error(`[${e.code ?? '?'}] ${e.message ?? 'Database error'}${e.details ? ` (${e.details})` : ''}`);

// ---------------------------------------------------------------------------
// The sale
// ---------------------------------------------------------------------------

/** The sale must exist. A User is told "not found" for a deleted sale, since Users never see those. */
async function loadSale(actor: Actor, transno: string): Promise<DbSale> {
  const { data, error } = await supabaseAdmin
    .from('sales')
    .select('transno, salesdate, custno, is_deleted')
    .eq('transno', transno)
    .maybeSingle();
  if (error) throw asError(error);
  if (!data || (actor.role === 'user' && data.is_deleted)) {
    throw new ServiceError(404, 'NOT_FOUND', 'That sale does not exist. Refresh the page.', 'Not found');
  }
  return data as DbSale;
}

async function head(sale: DbSale): Promise<SaleHead> {
  const { data, error } = await supabaseAdmin.from('customer').select('custname').eq('custno', sale.custno).maybeSingle();
  if (error) throw asError(error);
  return { transno: sale.transno, salesdate: String(sale.salesdate), custno: sale.custno, custname: String(data?.custname ?? '') };
}

/**
 * Total / Paid / Balance from Geliz's v_sale_payment_balances (S4-DBA-02): the sale total comes from v_sales_totals and
 * Paid is the sum of the ACTIVE payments, so this screen, the Sales list and the reports agree. A deleted sale is not
 * in the view, so it reads 0 / 0 / 0, like its total everywhere else.
 */
async function summaryFor(sale: DbSale): Promise<PaymentSummary> {
  const { data, error } = await supabaseAdmin
    .from('v_sale_payment_balances')
    .select('sale_total, total_payments, balance')
    .eq('transno', sale.transno)
    .maybeSingle();
  if (error) throw asError(error);
  if (!data) return { total: 0, paid: 0, balance: 0 };
  return { total: Number(data.sale_total ?? 0), paid: Number(data.total_payments ?? 0), balance: Number(data.balance ?? 0) };
}

// ---------------------------------------------------------------------------
// Reading: the payments of one sale
// ---------------------------------------------------------------------------

async function buildPayments(actor: Actor, sale: DbSale): Promise<PaymentRow[]> {
  const isAdmin = actor.role !== 'user';
  let q = supabaseAdmin.from('payment').select(isAdmin ? SELECT : USER_SELECT).eq('transno', sale.transno);
  if (!isAdmin) q = q.eq('is_deleted', false);
  const raw = await q.order('paydate', { ascending: true }).order('orno', { ascending: true });
  if (raw.error) throw asError(raw.error);

  return ((raw.data ?? []) as unknown as DbPayment[]).map((p) => {
    const base: PaymentRow = { orno: p.orno, transno: p.transno, paydate: String(p.paydate), amount: Number(p.amount) };
    if (!isAdmin) return base;
    return { ...base, status: p.is_deleted ? 'Inactive' : 'Active', stamp: p.stamp ?? null };
  });
}

/** Every OR number ever used, deleted ones included (a deleted receipt still holds its number). */
async function usedOrNumbers(): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('payment').select('orno');
  if (error) throw asError(error);
  return (data ?? []).map((r) => String(r.orno));
}

/**
 * Everything the Payments dialog needs, in one trip:
 *  - Admin / Superadmin: every payment with Status and Stamp (deleted ones included, so the Inactive tab works).
 *  - User: Active payments only, no Status / Stamp.
 * The suggested next OR number is only sent to someone who may add a payment.
 */
export async function getPayments(actor: CurrentUser, transno: string) {
  const sale = await loadSale(actor, transno);
  const [sh, payments, summary] = await Promise.all([head(sale), buildPayments(actor, sale), summaryFor(sale)]);

  const canAdd = !sale.is_deleted && (await hasRight(actor, PAYMENT_RIGHTS.add));
  const nextOr = canAdd ? nextOrNo(await usedOrNumbers()) : '';

  return { sale: sh, deleted: sale.is_deleted, payments, summary, canAdd, nextOr };
}

// ---------------------------------------------------------------------------
// Adding a payment: right checked on the server, validated again, Stamp written here
// ---------------------------------------------------------------------------

export async function addPayment(actor: CurrentUser, transno: string, input: unknown) {
  // 1) Rights, before anything else.
  if (!(await hasRight(actor, PAYMENT_RIGHTS.add))) {
    throw new ServiceError(403, 'FORBIDDEN', `You need the "${PAYMENT_RIGHTS.add}" right to do this.`, 'Not allowed');
  }

  // 2) The same field rules as the form.
  const v = validatePaymentInput((input && typeof input === 'object' ? input : {}) as Record<string, unknown>);
  if (!v.ok) throw new ServiceError(400, 'INVALID', v.error.message, v.error.title, v.error.fields);
  const value = v.value;

  // 3) The sale must exist (404) and be Active (409). A payment can never point at a sale that is not there.
  const sale = await loadSale(actor, transno);
  if (sale.is_deleted) {
    throw new ServiceError(409, 'SALE_DELETED', 'This sale is deleted. Restore it before adding a payment.', 'Sale is deleted');
  }

  // 4) The OR number is unique. A deleted receipt still holds its number.
  const dup = await supabaseAdmin.from('payment').select('orno').eq('orno', value.orno).maybeSingle();
  if (dup.error) throw asError(dup.error);
  if (dup.data) throw duplicateOr();

  // 5) Not more than what is still owed (wireframe S4-UIX-02, screen 01).
  const before = await summaryFor(sale);
  if (toCents(value.amount) > toCents(before.balance)) {
    throw new ServiceError(
      400,
      'OVERPAYMENT',
      before.balance > 0
        ? `Payment is more than the balance (${formatTotal(before.balance)}).`
        : 'This sale is already fully paid. There is no balance left to pay.',
      'Wrong Value',
      ['amount']
    );
  }

  // 6) Save. Status (is_deleted = false) and Stamp are set here, never taken from the browser.
  const { error } = await supabaseAdmin.from('payment').insert({
    orno: value.orno,
    transno,
    paydate: value.paydate,
    amount: value.amount,
    stamp: makeStamp('CREATED', actor.email),
    is_deleted: false,
  });
  if (error) {
    if (error.code === '23505') throw duplicateOr(); // two people used the same OR No at the same moment
    if (error.code === '23503') throw new ServiceError(404, 'NOT_FOUND', 'That sale does not exist. Refresh the page.', 'Not found');
    if (error.code === '22001') throw new ServiceError(400, 'INVALID', `OR No can be at most ${OR_MAX} characters.`, 'Wrong Value', ['orno']);
    throw asError(error);
  }

  // 7) Send back the fresh row and the new Total / Paid / Balance, so the dialog updates without a reload.
  const payments = await buildPayments(actor, sale);
  const payment = payments.find((p) => p.orno === value.orno) ?? null;
  return { payment, summary: await summaryFor(sale) };
}

const duplicateOr = () =>
  new ServiceError(409, 'DUPLICATE_OR', 'That OR No is already used. Every official receipt number must be unique.', 'Duplicate OR No', ['orno']);