// Pure helpers shared by the dialog (browser) and the API / service (server).
// No server-only imports here: this file is bundled into the browser.

export type StatusTab = 'Active' | 'Inactive' | 'All';

export type LineRow = {
  prodcode: string;
  description: string;
  quantity: number;
  /** Price from the price history as of the SALES DATE (not today), so an old sale keeps its old price. null = no price then. */
  unitprice: number | null;
  /** quantity x unit price. */
  linetotal: number;
  /** Only present for Admin / Superadmin. A User never receives these two fields. */
  status?: 'Active' | 'Inactive';
  stamp?: string | null;
};

export type SaleHead = { transno: string; salesdate: string; custno: string; custname: string };

export function countByStatus(rows: LineRow[]) {
  const active = rows.filter((r) => r.status === 'Active').length;
  return { Active: active, Inactive: rows.length - active, All: rows.length };
}

/** Rows without a `status` (a User's rows) are never removed by the tab. */
export function filterLines(rows: LineRow[], status: StatusTab): LineRow[] {
  return rows.filter((r) => status === 'All' || r.status === undefined || r.status === status);
}

/** quantity x unit price, rounded to centavos exactly like ROUND(..., 2) in v_sales_line_amounts. */
export const lineAmount = (quantity: number, unitprice: number | null) =>
  Math.round(quantity * (unitprice ?? 0) * 100) / 100;

/** "P-001 — Industrial Widget A", the same text in the table and in the Product drop-down (Figures 25, 26). */
export const productLabel = (r: { prodcode: string; description: string }) => `${r.prodcode} — ${r.description}`;
