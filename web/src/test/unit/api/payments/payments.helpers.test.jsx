const { filterPayments, countByStatus, toCents } = require('@/lib/payments/filter');
const { nextOrNo, validatePaymentInput } = require('@/lib/payments/form');

const payments = [
  { orno: 'OR-0001', transno: 'T-001', paydate: '2026-03-01', amount: 50, status: 'Active' },
  { orno: 'OR-0002', transno: 'T-001', paydate: '2026-03-02', amount: 25.25, status: 'Inactive' },
  { orno: 'OR-0003', transno: 'T-002', paydate: '2026-03-03', amount: 10 },
];

describe('payment list helpers', () => {
  it('filters Admin rows by status without removing User rows that lack status', () => {
    expect(filterPayments(payments, 'Active').map((row) => row.orno)).toEqual(['OR-0001', 'OR-0003']);
    expect(filterPayments(payments, 'Inactive').map((row) => row.orno)).toEqual(['OR-0002', 'OR-0003']);
    expect(filterPayments(payments, 'All')).toHaveLength(3);
  });

  it('counts Active, Inactive, and All records', () => {
    expect(countByStatus(payments)).toEqual({ Active: 1, Inactive: 2, All: 3 });
  });
});

describe('payment form helpers', () => {
  it('trims and validates a valid receipt number, date, and amount', () => {
    expect(validatePaymentInput({ orno: ' OR-0004 ', paydate: '2026-03-04', amount: '1,250.50' })).toEqual({
      ok: true,
      value: { orno: 'OR-0004', paydate: '2026-03-04', amount: 1250.5 },
    });
  });

  it.each([
    [{ orno: '', paydate: '2026-03-04', amount: 10 }],
    [{ orno: 'OR-0004', paydate: '2026-02-30', amount: 10 }],
    [{ orno: 'OR-0004', paydate: '2026-03-04', amount: -1 }],
    [{ orno: 'OR-0004', paydate: '2026-03-04', amount: 0 }],
    [{ orno: 'OR-0004', paydate: '2026-03-04', amount: '1.001' }],
    [{ orno: '01234567890', paydate: '2026-03-04', amount: 10 }],
  ])('rejects invalid payment input %o', (input) => {
    expect(validatePaymentInput(input).ok).toBe(false);
  });

  it('generates the next OR number and ignores unrelated values', () => {
    expect(nextOrNo([])).toBe('OR-0001');
    expect(nextOrNo(['OR-0002', 'bad', 'OR-0010'])).toBe('OR-0011');
  });
});

describe('toCents', () => {
  it.each([
    [0.1 + 0.2, 30],
    [25.25, 2525],
    [100, 10000],
  ])('converts %s to integer centavos', (amount, expected) => {
    expect(toCents(amount)).toBe(expected);
  });
});
