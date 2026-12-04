// Rules for the Add / Edit Line form, shared by the form (browser) and the API routes (server), so the same value
// gets the same answer in both places. No server-only imports: bundled into the browser.
// The unit price, line total, Status and Stamp are NOT here: the server works them out, never the browser.

export const QTY_MAX = 999_999;

export type LineField = 'prodcode' | 'quantity';
export type LineInput = { prodcode: string; quantity: number };

export type FieldProblem = { title: string; message: string; fields: LineField[] };
export type Checked = { ok: true; value: LineInput } | { ok: false; error: FieldProblem };

export function validateLineInput(input: { prodcode?: unknown; quantity?: unknown }): Checked {
  const prodcode = typeof input.prodcode === 'string' ? input.prodcode.trim() : '';
  // Quantity may arrive as a number (API) or as typed text (form).
  const qtext =
    typeof input.quantity === 'number' && Number.isFinite(input.quantity)
      ? String(input.quantity)
      : typeof input.quantity === 'string'
        ? input.quantity.trim()
        : '';

  // 1) Empty required fields
  const empty: LineField[] = [];
  if (!prodcode) empty.push('prodcode');
  if (!qtext) empty.push('quantity');
  if (empty.length) {
    const names = empty.map((k) => (k === 'prodcode' ? 'Product' : 'Quantity')).join(', ');
    return { ok: false, error: { title: 'Empty Field', message: `Please fill in: ${names}.`, fields: empty } };
  }

  // 2) Wrong values
  if (!/^\d+$/.test(qtext) || Number(qtext) <= 0) {
    return { ok: false, error: { title: 'Wrong Value', message: 'Quantity must be a whole number above zero.', fields: ['quantity'] } };
  }
  if (Number(qtext) > QTY_MAX) {
    return {
      ok: false,
      error: { title: 'Wrong Value', message: `Quantity can be at most ${QTY_MAX.toLocaleString('en-US')}.`, fields: ['quantity'] },
    };
  }

  return { ok: true, value: { prodcode, quantity: Number(qtext) } };
}
