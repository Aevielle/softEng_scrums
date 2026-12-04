// Rules for the Add Payment form, shared by the form (browser) and the API route (server), so the same value gets
// the same answer in both places. No server-only imports: bundled into the browser.
// The sale, Status and Stamp are NOT here: the sale comes from the URL, the rest is filled in by the server.
// Whether the sale exists, whether the OR No is already used and whether the amount is more than the balance are
// checked on the server, against the database.

import { isValidDate } from '@/lib/products/prices';

export const OR_MAX = 10; // "OR-0003" is 7 characters
export const AMOUNT_MAX = 9_999_999_999.99; // numeric(12,2)

export type PaymentField = 'orno' | 'paydate' | 'amount';
export type PaymentInput = { orno: string; paydate: string; amount: number };

export type FieldProblem = { title: string; message: string; fields: PaymentField[] };
export type Checked = { ok: true; value: PaymentInput } | { ok: false; error: FieldProblem };

const LABEL: Record<PaymentField, string> = { orno: 'OR No', paydate: 'Pay date', amount: 'Amount' };

export function validatePaymentInput(input: { orno?: unknown; paydate?: unknown; amount?: unknown }): Checked {
  const orno = typeof input.orno === 'string' ? input.orno.trim() : '';
  const paydate = typeof input.paydate === 'string' ? input.paydate.trim() : '';
  // Amount may arrive as a number (API) or as typed text (form).
  const atext =
    typeof input.amount === 'number' && Number.isFinite(input.amount)
      ? String(input.amount)
      : typeof input.amount === 'string'
        ? input.amount.trim().replace(/,/g, '')
        : '';

  // 1) Empty required fields
  const empty = ([['orno', orno], ['paydate', paydate], ['amount', atext]] as const).filter(([, v]) => !v).map(([k]) => k);
  if (empty.length) {
    return {
      ok: false,
      error: { title: 'Empty Field', message: `Please fill in: ${empty.map((k) => LABEL[k]).join(', ')}.`, fields: [...empty] },
    };
  }

  // 2) Wrong values
  if (orno.length > OR_MAX) {
    return { ok: false, error: { title: 'Wrong Value', message: `OR No can be at most ${OR_MAX} characters.`, fields: ['orno'] } };
  }
  if (!isValidDate(paydate)) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Enter a real pay date (YYYY-MM-DD).', fields: ['paydate'] } };
  }
  if (/^-/.test(atext)) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Amount must be more than 0.', fields: ['amount'] } };
  }
  // A plain number with at most 2 decimals: no "1e3", no "12abc".
  if (!/^\d+(\.\d{1,2})?$/.test(atext) && !/^\.\d{1,2}$/.test(atext)) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Amount must be a number with at most 2 decimals.', fields: ['amount'] } };
  }
  const amount = Number(atext);
  if (!(amount > 0)) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Amount must be more than 0.', fields: ['amount'] } };
  }
  if (amount > AMOUNT_MAX) {
    return { ok: false, error: { title: 'Wrong Value', message: 'That amount is too large.', fields: ['amount'] } };
  }

  return { ok: true, value: { orno, paydate, amount } };
}

/** Next receipt number from the ones already used: OR-0002 -> OR-0003. Starts at OR-0001 on an empty table. */
export function nextOrNo(existing: string[]): string {
  let max = 0;
  let width = 4;
  for (const o of existing) {
    const m = /^OR-(\d+)$/i.exec(o.trim());
    if (!m) continue;
    const n = Number(m[1]);
    if (n >= max) {
      max = n;
      width = Math.max(m[1].length, 4);
    }
  }
  return `OR-${String(max + 1).padStart(width, '0')}`;
}