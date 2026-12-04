import { supabaseAdmin } from '@/lib/supabase/admin';
import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight } from '@/lib/auth/rights';
import { makeStamp } from '@/lib/stamp';
import { ServiceError } from '@/lib/users/service';
import { currentPrice, currentPrices } from '@/lib/products/prices-service';
import { pickCurrentPrice } from '@/lib/products/prices';
import { LINE_RIGHTS, type LineRightName } from './rights';
import { lineAmount, productLabel, type LineRow, type SaleHead } from './filter';
import { validateLineInput } from './form';

type Actor = { role: string };

// Columns of the salesdetail table (one row per product per sale: transno + prodcode is the key).
// ASSUMPTION: salesdetail has a `stamp` column (Figure 25 shows one) and is_deleted (the S4-DBA-01 views read it).
// No SQL file is added in this ticket.
const SELECT = 'transno, prodcode, quantity, stamp, is_deleted';
const USER_SELECT = 'transno, prodcode, quantity';

type DbLine = { transno: string; prodcode: string; quantity: number | string; stamp?: string | null; is_deleted?: boolean };
type DbSale = { transno: string; salesdate: string; custno: string; is_deleted: boolean };

// Turns a Supabase error object into a normal Error, so the overlay shows the real code and message.
const asError = (e: { message?: string; code?: string; details?: string }) =>
  new Error(`[${e.code ?? '?'}] ${e.message ?? 'Database error'}${e.details ? ` (${e.details})` : ''}`);

// ---------------------------------------------------------------------------
// Reading: the sale, its lines, and the total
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
    throw new ServiceError(404, 'NOT_FOUND', 'That sale no longer exists. Refresh the page.', 'Not found');
  }
  return data as DbSale;
}

/** Add / Edit / Delete / Restore only work on an Active sale (an Admin restores the sale first). */
async function loadWritableSale(actor: Actor, transno: string): Promise<DbSale> {
  const sale = await loadSale(actor, transno);
  if (sale.is_deleted) {
    throw new ServiceError(409, 'SALE_DELETED', 'This sale is deleted. Restore it before changing its lines.', 'Sale is deleted');
  }
  return sale;
}

async function head(sale: DbSale): Promise<SaleHead> {
  const { data, error } = await supabaseAdmin.from('customer').select('custname').eq('custno', sale.custno).maybeSingle();
  if (error) throw asError(error);
  return { transno: sale.transno, salesdate: String(sale.salesdate), custno: sale.custno, custname: String(data?.custname ?? '') };
}

/**
 * The lines of one sale, with unit price and line total, and the sale total.
 *
 * Active lines get their unit price and line amount from Geliz's v_sales_line_amounts (S4-DBA-01), so the lines
 * add up to exactly the total the Sales list shows (that total comes from v_sales_totals, same rule). Both
 * use the price on the SALES DATE, never today's price. A line that is no longer in that view (a deleted line)
 * is priced here with the same rule, only to show it to Admins; it never counts toward the total.
 * The total is 0.00 for a deleted sale, as everywhere else.
 */
async function buildLines(actor: Actor, sale: DbSale): Promise<{ lines: LineRow[]; total: number }> {
  const isAdmin = actor.role !== 'user';

  let q = supabaseAdmin.from('salesdetail').select(isAdmin ? SELECT : USER_SELECT).eq('transno', sale.transno);
  if (!isAdmin) q = q.eq('is_deleted', false);
  const raw = await q.order('prodcode', { ascending: true });
  if (raw.error) throw asError(raw.error);
  const dbLines = (raw.data ?? []) as unknown as DbLine[];

  const [amountsRes, productsRes] = await Promise.all([
    supabaseAdmin.from('v_sales_line_amounts').select('prodcode, unit_price, line_amount').eq('transno', sale.transno),
    supabaseAdmin.from('product').select('prodcode, description'),
  ]);
  if (amountsRes.error) throw asError(amountsRes.error);
  if (productsRes.error) throw asError(productsRes.error);

  const amounts = new Map(
    (amountsRes.data ?? []).map((r) => [
      String(r.prodcode),
      { unit: r.unit_price == null ? null : Number(r.unit_price), amount: Number(r.line_amount ?? 0) },
    ])
  );
  const names = new Map((productsRes.data ?? []).map((r) => [String(r.prodcode), String(r.description ?? '')]));

  // Prices for lines that are not in the view (deleted lines): same "latest price on or before the sales date" rule.
  const missing = dbLines.filter((l) => !amounts.has(l.prodcode)).map((l) => l.prodcode);
  const fallback = new Map<string, number | null>();
  if (missing.length) {
    const ph = await supabaseAdmin
      .from('pricehist')
      .select('prodcode, effdate, unitprice, stamp')
      .in('prodcode', missing)
      .lte('effdate', String(sale.salesdate));
    if (ph.error) throw asError(ph.error);
    for (const code of new Set(missing)) {
      fallback.set(code, pickCurrentPrice((ph.data ?? []).filter((p) => p.prodcode === code), String(sale.salesdate)));
    }
  }

  const lines: LineRow[] = dbLines.map((l) => {
    const qty = Number(l.quantity);
    const a = amounts.get(l.prodcode);
    const unitprice = a ? a.unit : (fallback.get(l.prodcode) ?? null);
    const base: LineRow = {
      prodcode: l.prodcode,
      description: names.get(l.prodcode) ?? '',
      quantity: qty,
      unitprice,
      linetotal: a ? a.amount : lineAmount(qty, unitprice),
    };
    if (!isAdmin) return base;
    return { ...base, status: l.is_deleted ? 'Inactive' : 'Active', stamp: l.stamp ?? null };
  });

  // Total = sum of the ACTIVE lines. For a User every row is active; for an Admin the status says which count.
  const total = sale.is_deleted
    ? 0
    : Math.round(lines.filter((l) => l.status !== 'Inactive').reduce((s, l) => s + l.linetotal, 0) * 100) / 100;
  return { lines, total };
}

/**
 * Everything the Sale Details dialog needs (Figures 25 and 26), in one trip:
 *  - Admin / Superadmin: every line with Status and Stamp (deleted lines included, so the Inactive tab works).
 *  - User: Active lines only, no Status / Stamp.
 * The product drop-down and the prices for the live "10 x 13.75" preview are only sent to someone who may add or edit.
 */
export async function getSaleDetails(actor: CurrentUser, transno: string) {
  await requireRight(actor, LINE_RIGHTS.view);
  const sale = await loadSale(actor, transno);
  const [sh, built] = await Promise.all([head(sale), buildLines(actor, sale)]);

  let options: { value: string; label: string }[] = [];
  let prices: Record<string, number> = {};
  const canWrite = !sale.is_deleted && ((await hasRight(actor, LINE_RIGHTS.add)) || (await hasRight(actor, LINE_RIGHTS.edit)));
  if (canWrite) {
    const products = await supabaseAdmin.from('product').select('prodcode, description').eq('is_deleted', false).order('prodcode', { ascending: true });
    if (products.error) throw asError(products.error);
    options = (products.data ?? []).map((p) => ({
      value: String(p.prodcode),
      label: productLabel({ prodcode: String(p.prodcode), description: String(p.description ?? '') }),
    }));
    // Price as of the sales date for every product (only used for the preview; the saved price is read back from the view).
    prices = Object.fromEntries(await currentPrices(String(sale.salesdate)));
  }

  return { sale: sh, deleted: sale.is_deleted, lines: built.lines, total: built.total, options, prices };
}

// ---------------------------------------------------------------------------
// Add / Edit / Delete / Restore a line. Each checks its right on the server, validates again, and writes the Stamp.
// ---------------------------------------------------------------------------

async function requireRight(actor: CurrentUser, rightName: LineRightName) {
  if (!(await hasRight(actor, rightName))) {
    throw new ServiceError(403, 'FORBIDDEN', `You need the "${rightName}" right to do this.`, 'Not allowed');
  }
}

function checked(input: unknown) {
  const v = validateLineInput((input && typeof input === 'object' ? input : {}) as Record<string, unknown>);
  if (!v.ok) throw new ServiceError(400, 'INVALID', v.error.message, v.error.title, v.error.fields);
  return v.value;
}

/** The product must exist and be Active, and must have a price on the sales date (that price is what the line uses). */
async function checkProduct(prodcode: string, salesdate: string) {
  const { data, error } = await supabaseAdmin.from('product').select('prodcode, is_deleted').eq('prodcode', prodcode).maybeSingle();
  if (error) throw asError(error);
  if (!data) throw new ServiceError(400, 'INVALID', 'That product does not exist. Choose one from the list.', 'Wrong Value', ['prodcode']);
  if (data.is_deleted) throw new ServiceError(400, 'INVALID', 'That product is Inactive. Choose an active product.', 'Wrong Value', ['prodcode']);

  if ((await currentPrice(prodcode, salesdate)) === null) {
    throw new ServiceError(
      400,
      'NO_PRICE',
      `${prodcode} has no price on or before the sales date (${salesdate}). Add a price in Price History first.`,
      'No price for that date',
      ['prodcode']
    );
  }
}

/** One row per product per sale. A deleted line still holds the key, so it is named in the message. */
async function assertLineFree(actor: Actor, transno: string, prodcode: string) {
  const { data, error } = await supabaseAdmin
    .from('salesdetail')
    .select('prodcode, is_deleted')
    .eq('transno', transno)
    .eq('prodcode', prodcode)
    .maybeSingle();
  if (error) throw asError(error);
  if (data) throw duplicate(actor, !!data.is_deleted);
}

const duplicate = (actor: Actor, deletedOne: boolean) =>
  new ServiceError(
    409,
    'DUPLICATE_LINE',
    actor.role !== 'user' && deletedOne
      ? 'A deleted line for this product is already on this sale. Restore it (or edit it) instead.'
      : 'This product is already on this sale. Edit its line instead.',
    'Duplicate product',
    ['prodcode']
  );

async function loadLine(sale: DbSale, prodcode: string): Promise<DbLine> {
  const { data, error } = await supabaseAdmin.from('salesdetail').select(SELECT).eq('transno', sale.transno).eq('prodcode', prodcode).maybeSingle();
  if (error) throw asError(error);
  if (!data) throw new ServiceError(404, 'NOT_FOUND', 'That line no longer exists. Reopen the dialog.', 'Not found');
  return data as unknown as DbLine;
}

/** After a change: the fresh line (price read back from the view) and the new sale total. */
async function result(actor: Actor, sale: DbSale, prodcode: string) {
  const { lines, total } = await buildLines(actor, sale);
  return { line: lines.find((l) => l.prodcode === prodcode) ?? null, total };
}

export async function addLine(actor: CurrentUser, transno: string, input: unknown) {
  await requireRight(actor, LINE_RIGHTS.add);
  const value = checked(input);
  const sale = await loadWritableSale(actor, transno);
  await checkProduct(value.prodcode, String(sale.salesdate));
  await assertLineFree(actor, transno, value.prodcode);

  const { error } = await supabaseAdmin
    .from('salesdetail')
    .insert({ transno, prodcode: value.prodcode, quantity: value.quantity, stamp: makeStamp('CREATED', actor.email), is_deleted: false });
  if (error) {
    if (error.code === '23505') throw duplicate(actor, false); // two people added the same product at the same moment
    if (error.code === '23503') throw new ServiceError(400, 'INVALID', 'The product or sale no longer exists. Reopen the dialog.', 'Wrong Value', ['prodcode']);
    throw asError(error);
  }
  return result(actor, sale, value.prodcode);
}

export async function updateLine(actor: CurrentUser, transno: string, oldProdcode: string, input: unknown) {
  await requireRight(actor, LINE_RIGHTS.edit);
  const value = checked(input);
  const sale = await loadWritableSale(actor, transno);

  const cur = await loadLine(sale, oldProdcode);
  if (cur.is_deleted) throw new ServiceError(409, 'LINE_DELETED', 'This line is deleted. Restore it before editing.', 'Cannot edit');

  // Changing the product moves the line to another key, so the new product gets the same checks as an Add.
  if (value.prodcode !== oldProdcode) {
    await checkProduct(value.prodcode, String(sale.salesdate));
    await assertLineFree(actor, transno, value.prodcode);
  }

  // "Not deleted" is part of the UPDATE itself, so a line deleted a second ago can never be edited.
  const { data, error } = await supabaseAdmin
    .from('salesdetail')
    .update({ prodcode: value.prodcode, quantity: value.quantity, stamp: makeStamp('EDITED', actor.email) })
    .eq('transno', transno)
    .eq('prodcode', oldProdcode)
    .eq('is_deleted', false)
    .select('prodcode');
  if (error) {
    if (error.code === '23505') throw duplicate(actor, false);
    throw asError(error);
  }
  if (!data?.length) throw new ServiceError(409, 'LINE_DELETED', 'This line is deleted. Restore it before editing.', 'Cannot edit');
  return { ...(await result(actor, sale, value.prodcode)), replaced: oldProdcode };
}

/** Soft delete (guide section 2.3): the row stays, is_deleted = true and the Stamp reads DELETED <who> <when>. */
export async function deleteLine(actor: CurrentUser, transno: string, prodcode: string) {
  await requireRight(actor, LINE_RIGHTS.del);
  const sale = await loadWritableSale(actor, transno);
  const cur = await loadLine(sale, prodcode);
  if (cur.is_deleted) throw new ServiceError(409, 'LINE_DELETED', 'This line is already deleted.', 'Already deleted');

  const { data, error } = await supabaseAdmin
    .from('salesdetail')
    .update({ stamp: makeStamp('DELETED', actor.email), is_deleted: true })
    .eq('transno', transno)
    .eq('prodcode', prodcode)
    .eq('is_deleted', false)
    .select('prodcode');
  if (error) throw asError(error);
  if (!data?.length) throw new ServiceError(409, 'LINE_DELETED', 'This line is already deleted.', 'Already deleted');
  return result(actor, sale, prodcode);
}

/** Restore: Admin and Superadmin only (a User is refused whatever rights they hold). */
export async function restoreLine(actor: CurrentUser, transno: string, prodcode: string) {
  if (actor.role === 'user') {
    throw new ServiceError(403, 'FORBIDDEN', 'Only an Admin or Superadmin can restore a line.', 'Not allowed');
  }
  const sale = await loadWritableSale(actor, transno);
  const cur = await loadLine(sale, prodcode);
  if (!cur.is_deleted) throw new ServiceError(409, 'LINE_ACTIVE', 'This line is already active.', 'Already active');

  // Same shape as everywhere else: the Stamp after a restore reads EDITED <who> <when>.
  const { data, error } = await supabaseAdmin
    .from('salesdetail')
    .update({ stamp: makeStamp('EDITED', actor.email), is_deleted: false })
    .eq('transno', transno)
    .eq('prodcode', prodcode)
    .eq('is_deleted', true)
    .select('prodcode');
  if (error) throw asError(error);
  if (!data?.length) throw new ServiceError(409, 'LINE_ACTIVE', 'This line is already active.', 'Already active');
  return result(actor, sale, prodcode);
}
