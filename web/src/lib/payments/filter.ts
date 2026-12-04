// Pure helpers shared by the dialog (browser) and the service (server).
// No server-only imports here: this file is bundled into the browser.

export type StatusTab = 'Active' | 'Inactive' | 'All';

export type PaymentRow = {
  orno: string;
  transno: string;
  /** DATE column, "YYYY-MM-DD". Shown as-is, never run through Date (no time-zone shift). */
  paydate: string;
  amount: number;
  /** Only present for Admin / Superadmin. A User never receives these two fields. */
  status?: 'Active' | 'Inactive';
  stamp?: string | null;
};

/** Total / Paid / Balance of one sale, from Geliz's v_sale_payment_balances (S4-DBA-02). */
export type PaymentSummary = { total: number; paid: number; balance: number };

export type SaleHead = { transno: string; salesdate: string; custno: string; custname: string };

export function countByStatus(rows: PaymentRow[]) {
  const active = rows.filter((r) => r.status === 'Active').length;
  return { Active: active, Inactive: rows.length - active, All: rows.length };
}

/** Rows without a `status` (a User's rows) are never removed by the tab. */
export function filterPayments(rows: PaymentRow[], status: StatusTab): PaymentRow[] {
  return rows.filter((r) => status === 'All' || r.status === undefined || r.status === status);
}

/** Money in centavos, so "more than the balance" is never decided by a floating point error. */
export const toCents = (n: number) => Math.round(n * 100);