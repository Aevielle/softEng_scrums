// Rules for the New Sale / Edit Sale header form (Figure 24), shared by the form (browser) and the API routes
// (server), so the same value gets the same answer in both places. No server-only imports: bundled into the browser.
// The transaction number, the total, Status and Stamp are NOT here: the server fills them in, never the browser.

import { isValidDate } from '@/lib/products/prices';

export type SaleField = 'salesdate' | 'custno' | 'empno';
export type SaleInput = { salesdate: string; custno: string; empno: string };

export type FieldProblem = {
  title: string; // short heading, shown in bold in the toast
  message: string;
  fields: SaleField[]; // inputs to highlight
};

export type Checked = { ok: true; value: SaleInput } | { ok: false; error: FieldProblem };

const LABEL: Record<SaleField, string> = { salesdate: 'Sales date', custno: 'Customer', empno: 'Employee (salesperson)' };

export function validateSaleInput(input: { salesdate?: unknown; custno?: unknown; empno?: unknown }): Checked {
  const salesdate = typeof input.salesdate === 'string' ? input.salesdate.trim() : '';
  const custno = typeof input.custno === 'string' ? input.custno.trim() : '';
  const empno = typeof input.empno === 'string' ? input.empno.trim() : '';

  // 1) Empty required fields
  const empty = (
    [['salesdate', salesdate], ['custno', custno], ['empno', empno]] as const
  )
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (empty.length) {
    return {
      ok: false,
      error: { title: 'Empty Field', message: `Please fill in: ${empty.map((k) => LABEL[k]).join(', ')}.`, fields: [...empty] },
    };
  }

  // 2) Wrong values (that the customer / employee really exist is checked on the server, against the tables)
  if (!isValidDate(salesdate)) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Enter a real sales date (YYYY-MM-DD).', fields: ['salesdate'] } };
  }

  return { ok: true, value: { salesdate, custno, empno } };
}

/**
 * Next transaction number from the numbers already in the table: T-004 -> T-005.
 * It keeps the style of the highest existing number (with or without the dash, same number of digits),
 * and starts at T-001 on an empty table. Same idea as nextEmpNo.
 */
export function nextTransNo(existing: string[]): string {
  let max = 0;
  let dash = '-';
  let width = 3;
  for (const t of existing) {
    const m = /^T(-?)(\d+)$/i.exec(t.trim());
    if (!m) continue;
    const n = Number(m[2]);
    if (n >= max) {
      max = n;
      dash = m[1];
      width = Math.max(3, m[2].length);
    }
  }
  return `T${dash}${String(max + 1).padStart(width, '0')}`;
}
