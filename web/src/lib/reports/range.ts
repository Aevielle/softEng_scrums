// From / To / Top N of the ranking reports (S4-DEV-05). Browser-safe: the Reports page checks the inputs with this
// before asking, and the server checks them again with the SAME function, so the two can never disagree.

export const DEFAULT_TOPN = 10;
export const MAX_TOPN = 1000;

export type RangeInput = { from?: unknown; to?: unknown; topn?: unknown };

/** What a report runs with. from / to are '' when left empty (= no limit on that side). */
export type RangeValue = { from: string; to: string; topn: number };

export type RangeCheck =
  | { ok: true; value: RangeValue }
  | { ok: false; field: 'from' | 'to' | 'topn'; message: string };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True only for a real calendar day written as YYYY-MM-DD ("2026-02-30" is rejected). */
function isRealDate(s: string): boolean {
  const m = DATE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');

/**
 * Anything may arrive here (a query string is untrusted). Empty From / To mean "no limit on that side" (like the
 * mockup); an empty Top N means the default of 10. Dates are compared as text, which is safe for YYYY-MM-DD.
 */
export function checkRange(input: RangeInput): RangeCheck {
  const from = text(input.from);
  const to = text(input.to);
  const n = text(input.topn);

  if (from && !isRealDate(from)) return { ok: false, field: 'from', message: 'Enter a real From date.' };
  if (to && !isRealDate(to)) return { ok: false, field: 'to', message: 'Enter a real To date.' };
  if (from && to && from > to) return { ok: false, field: 'from', message: 'The From date must be on or before the To date.' };

  let topn = DEFAULT_TOPN;
  if (n) {
    if (!/^\d+$/.test(n) || Number(n) < 1 || Number(n) > MAX_TOPN) {
      return { ok: false, field: 'topn', message: `Top N must be a whole number from 1 to ${MAX_TOPN}.` };
    }
    topn = Number(n);
  }
  return { ok: true, value: { from, to, topn } };
}
