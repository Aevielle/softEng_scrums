// Pure helpers shared by the page (browser) and the API route, so search and tabs behave the same everywhere.
// No server-only imports here: this file is bundled into the browser. (Same idea as lib/customers/filter.ts.)

export type StatusTab = 'Active' | 'Inactive' | 'All';

export type SaleRow = {
  transno: string;
  /** DATE column, "YYYY-MM-DD". Shown as-is, never run through Date (no time-zone shift). */
  salesdate: string;
  custno: string;
  custname: string;
  empno: string;
  /** "Maria Santos". */
  empname: string;
  /** Worked out from the lines by v_sales_totals (0 for a deleted sale). Never typed, never sent by the browser. */
  total: number;
  /** Sum of the ACTIVE payments, from v_sale_payment_balances (S4-DBA-02). 0 for a deleted sale. */
  paid: number;
  /** total - paid, worked out by the same view. 0 when the sale is fully paid or deleted. */
  balance: number;
  /** Only present for Admin / Superadmin. A User never receives these two fields. */
  status?: 'Active' | 'Inactive';
  stamp?: string | null;
};

/** One option of the Customer / Salesperson drop-downs. */
export type PickOption = { value: string; label: string };

export function countByStatus(rows: SaleRow[]) {
  const active = rows.filter((r) => r.status === 'Active').length;
  return { Active: active, Inactive: rows.length - active, All: rows.length };
}

/** Sales and Reports money is always US dollars, like the student guide: $234.50. */
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const formatTotal = (n: number) => usd.format(n);

/** "C-001 — Acme Corporation", the same text in the list and in the drop-downs (Figures 23 and 24). */
export const customerLabel = (r: { custno: string; custname: string }) => `${r.custno} — ${r.custname}`;
export const employeeLabel = (r: { empno: string; empname: string }) => `${r.empno} — ${r.empname}`;

/**
 * Search runs on every column the list shows (number, date, customer, salesperson, total).
 * Case and outer spaces are ignored. Rows without a `status` (a User's rows) are never removed by the status tab.
 */
export function filterSales(rows: SaleRow[], opts: { q?: string; status?: StatusTab }): SaleRow[] {
  const q = (opts.q ?? '').trim().toLowerCase();
  const status = opts.status ?? 'All';

  return rows.filter((r) => {
    if (status !== 'All' && r.status !== undefined && r.status !== status) return false;
    if (!q) return true;
    // Any value can be missing (a sale whose customer or salesperson is empty, a view row that is not there):
    // treat it as '' so typing in the search box can never throw. Same idea as the other lists' (v ?? '').
    const total = Number(r.total ?? 0);
    const paid = Number(r.paid ?? 0);
    const balance = Number(r.balance ?? 0);
    return [
      r.transno,
      r.salesdate,
      r.custno,
      r.custname,
      r.empno,
      r.empname,
      total.toFixed(2),
      formatTotal(total),
      paid.toFixed(2),
      formatTotal(paid),
      balance.toFixed(2),
      formatTotal(balance),
    ].some((v) => String(v ?? '').toLowerCase().includes(q));
  });
}