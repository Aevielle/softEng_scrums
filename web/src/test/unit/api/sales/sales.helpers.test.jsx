const { filterSales, countByStatus } = require('@/lib/sales/filter');
const { nextTransNo, validateSaleInput } = require('@/lib/sales/form');
const { lineAmount, productLabel } = require('@/lib/salesdetail/filter');
const { validateLineInput } = require('@/lib/salesdetail/form');
const { pickCurrentPrice } = require('@/lib/products/prices');

const sales = [
  {
    transno: 'T-001',
    salesdate: '2026-03-01',
    custno: 'C-001',
    custname: 'Acme Corporation',
    empno: 'E-001',
    empname: 'Maria Santos',
    total: 137.5,
    paid: 50,
    balance: 87.5,
    status: 'Active',
  },
  {
    transno: 'T-002',
    salesdate: '2026-03-02',
    custno: 'C-002',
    custname: 'Northwind',
    empno: 'E-002',
    empname: 'Alex Reyes',
    total: 0,
    paid: 0,
    balance: 0,
    status: 'Inactive',
  },
];

describe('sales list helpers', () => {
  it.each([
    ['  t-001 ', ['T-001']],
    ['acme', ['T-001']],
    ['maria', ['T-001']],
    ['87.50', ['T-001']],
  ])('searches visible sales fields with query %s', (q, expected) => {
    expect(filterSales(sales, { q }).map((row) => row.transno)).toEqual(expected);
  });

  it('combines status and search and preserves User rows without status metadata', () => {
    expect(filterSales(sales, { status: 'Active' }).map((row) => row.transno)).toEqual(['T-001']);
    const userRows = sales.map(({ status, ...row }) => row);
    expect(filterSales(userRows, { status: 'Inactive' })).toHaveLength(2);
  });

  it('counts Active, Inactive, and All rows', () => {
    expect(countByStatus(sales)).toEqual({ Active: 1, Inactive: 1, All: 2 });
  });
});

describe('sale form helpers', () => {
  it('requires a valid calendar date, customer, and salesperson', () => {
    expect(validateSaleInput({ salesdate: '2026-02-30', custno: 'C-001', empno: 'E-001' }).ok).toBe(false);
    expect(validateSaleInput({ salesdate: '2026-03-01', custno: '', empno: 'E-001' }).ok).toBe(false);
    expect(validateSaleInput({ salesdate: '2026-03-01', custno: 'C-001', empno: 'E-001' })).toEqual({
      ok: true,
      value: { salesdate: '2026-03-01', custno: 'C-001', empno: 'E-001' },
    });
  });

  it('assigns the next transaction number while ignoring unrelated values', () => {
    expect(nextTransNo([])).toBe('T-001');
    expect(nextTransNo(['T-008', 'other', 'T-010'])).toBe('T-011');
  });
});

describe('sales detail helpers', () => {
  it('accepts a positive whole quantity and rejects invalid or excessive quantities', () => {
    expect(validateLineInput({ prodcode: 'P-001', quantity: '3' })).toEqual({
      ok: true,
      value: { prodcode: 'P-001', quantity: 3 },
    });
    for (const quantity of ['0', '-1', '1.5', '1000000']) {
      expect(validateLineInput({ prodcode: 'P-001', quantity }).ok).toBe(false);
    }
  });

  it('calculates line amounts in centavos and treats a missing historical price as zero', () => {
    expect(lineAmount(3, 13.335)).toBe(40.01);
    expect(lineAmount(3, null)).toBe(0);
  });

  it('formats the product code and description together', () => {
    expect(productLabel({ prodcode: 'P-001', description: 'Industrial Widget' })).toBe('P-001 — Industrial Widget');
  });

  it('selects the latest active price on or before the sale date', () => {
    const history = [
      { effdate: '2026-03-01', unitprice: 12.5 },
      { effdate: '2026-03-12', unitprice: 20, stamp: 'DELETED Admin 2026-03-13' },
      { effdate: '2026-03-10', unitprice: 15 },
      { effdate: '2026-04-01', unitprice: 30 },
    ];
    expect(pickCurrentPrice(history, '2026-03-15')).toBe(15);
    expect(pickCurrentPrice(history, '2026-02-28')).toBeNull();
  });
});
