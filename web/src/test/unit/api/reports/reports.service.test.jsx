jest.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: { from: jest.fn() },
}));
jest.mock('@/lib/auth/rights', () => ({
  hasRight: jest.fn(),
  rightsFor: jest.fn(),
}));
jest.mock('@/lib/jobhistory/access', () => ({
  canSeeSalary: jest.fn(),
  canViewHistory: jest.fn(),
}));
jest.mock('@/lib/products/prices-service', () => ({
  currentPrices: jest.fn(),
}));
jest.mock('@/lib/products/common', () => ({
  today: jest.fn(() => '2026-03-31'),
}));

import { supabaseAdmin } from '@/lib/supabase/admin';
import { hasRight, rightsFor } from '@/lib/auth/rights';
import { canSeeSalary, canViewHistory } from '@/lib/jobhistory/access';
import { currentPrices } from '@/lib/products/prices-service';
import { REPORTS, REPORT_RIGHTS } from '@/lib/reports/rights';
import { runReport, allowedReports } from '@/lib/reports/service';

const employeeRows = [
  {
    empno: 'E-001',
    lastname: 'Santos',
    firstname: 'Maria',
    gender: 'Female',
    birthdate: '1990-02-03',
    hiredate: '2020-01-02',
    sepdate: null,
    is_deleted: false,
  },
  {
    empno: 'E-002',
    lastname: 'Reyes',
    firstname: 'Alex',
    gender: 'Male',
    birthdate: '1985-04-06',
    hiredate: '2019-03-04',
    sepdate: '2025-01-01',
    is_deleted: null,
  },
  {
    empno: 'E-003',
    lastname: 'Deleted',
    firstname: 'Employee',
    gender: 'Other',
    birthdate: '1992-01-01',
    hiredate: '2022-01-01',
    sepdate: null,
    is_deleted: true,
  },
];

const salesRows = [
  { transno: 'T-000', salesdate: '2026-02-28', custno: 'C-001', empno: 'E-001', total_amount: 500, is_deleted: false },
  { transno: 'T-001', salesdate: '2026-03-10', custno: 'C-001', empno: 'E-001', total_amount: 100, is_deleted: false },
  { transno: 'T-002', salesdate: '2026-03-31', custno: 'C-002', empno: 'E-001', total_amount: 250, is_deleted: null },
  { transno: 'T-003', salesdate: '2026-04-01', custno: 'C-001', empno: 'E-002', total_amount: 50, is_deleted: false },
  { transno: 'T-004', salesdate: '2026-03-15', custno: 'C-001', empno: 'E-002', total_amount: 0.01, is_deleted: false },
];

const fixtures = {
  product: [
    { prodcode: 'P-001', description: 'Widget', unit: 'each', is_deleted: false },
    { prodcode: 'P-002', description: null, unit: null, is_deleted: null },
    { prodcode: 'P-003', description: 'Deleted', unit: 'each', is_deleted: true },
  ],
  employee: employeeRows,
  jobhistory: [
    { empno: 'E-001', effdate: '2025-01-01', jobcode: 'J-001', deptcode: 'D-001', salary: 50000, is_deleted: false },
    { empno: 'E-001', effdate: '2024-01-01', jobcode: 'J-002', deptcode: 'D-001', salary: 45000, is_deleted: null },
    { empno: 'E-001', effdate: '2023-01-01', jobcode: 'J-003', deptcode: 'D-002', salary: 40000, is_deleted: true },
  ],
  job: [
    { jobcode: 'J-001', jobdesc: 'Manager', is_deleted: false },
    { jobcode: 'J-002', jobdesc: 'Analyst', is_deleted: false },
  ],
  department: [
    { deptcode: 'D-001', deptname: 'Sales', is_deleted: false },
    { deptcode: 'D-002', deptname: 'Operations', is_deleted: false },
  ],
  customer: [
    { custno: 'C-001', custname: 'Acme', is_deleted: false },
    { custno: 'C-002', custname: 'Northwind', is_deleted: null },
    { custno: 'C-003', custname: 'Deleted', is_deleted: true },
  ],
  v_sales_totals: salesRows,
  v_sales_line_amounts: [
    { transno: 'T-000', salesdate: '2026-02-28', prodcode: 'P-001', quantity: 5, line_amount: 500, is_deleted: false },
    { transno: 'T-001', salesdate: '2026-03-10', prodcode: 'P-001', quantity: 2, line_amount: 100, is_deleted: false },
    { transno: 'T-002', salesdate: '2026-03-31', prodcode: 'P-002', quantity: 3, line_amount: 250, is_deleted: false },
    { transno: 'T-003', salesdate: '2026-04-01', prodcode: 'P-002', quantity: 1, line_amount: 50, is_deleted: false },
    { transno: 'T-004', salesdate: '2026-03-15', prodcode: 'P-001', quantity: 1, line_amount: 0.01, is_deleted: false },
  ],
};

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function makeQuery(table) {
  const config = { table, filters: [], orders: [], start: 0, end: 999, limit: null };
  queryLog.push(config);
  const query = {};

  ['select', 'eq', 'is', 'gte', 'lte', 'in', 'or', 'order', 'range', 'limit'].forEach((method) => {
    query[method] = jest.fn((...args) => {
      if (method === 'eq' || method === 'is' || method === 'gte' || method === 'lte' || method === 'in') {
        config.filters.push([method, ...args]);
      } else if (method === 'or') {
        config.deletedFilter = args[0];
      } else if (method === 'order') {
        config.orders.push(args);
      } else if (method === 'range') {
        [config.start, config.end] = args;
      } else if (method === 'limit') {
        [config.limit] = args;
      } else if (method === 'select') {
        config.selection = args[0];
      }
      return query;
    });
  });

  query.then = (resolve, reject) => {
    try {
      let rows = [...(fixtures[table] ?? [])];
      if (config.deletedFilter) rows = rows.filter((row) => row.is_deleted == null || row.is_deleted === false);
      for (const [method, column, value] of config.filters) {
        if (method === 'eq') rows = rows.filter((row) => row[column] === value);
        if (method === 'is') rows = rows.filter((row) => row[column] === value);
        if (method === 'gte') rows = rows.filter((row) => row[column] >= value);
        if (method === 'lte') rows = rows.filter((row) => row[column] <= value);
        if (method === 'in') rows = rows.filter((row) => value.includes(row[column]));
      }
      for (const [column, options] of [...config.orders].reverse()) {
        rows.sort((a, b) => (options.ascending === false ? -1 : 1) * compare(a[column], b[column]));
      }
      if (config.limit !== null) rows = rows.slice(0, config.limit);
      else rows = rows.slice(config.start, config.end + 1);
      return Promise.resolve({ data: rows, error: null }).then(resolve, reject);
    } catch (error) {
      return Promise.reject(error).then(resolve, reject);
    }
  };
  return query;
}

let queryLog;

function actorWith(rights = []) {
  return { id: 20, role: 'user', rights };
}

beforeEach(() => {
  queryLog = [];
  jest.clearAllMocks();
  supabaseAdmin.from.mockImplementation(makeQuery);
  rightsFor.mockImplementation(async (actor) => ({ has: (right) => actor.rights.includes(right) }));
  hasRight.mockImplementation(async (actor, right) => actor.rights.includes(right));
  canViewHistory.mockImplementation(async (actor) => actor.rights.includes('View Job History'));
  canSeeSalary.mockImplementation(async (actor) =>
    actor.rights.includes('View Job History') && actor.rights.includes('View Salary (in Job History)')
  );
  currentPrices.mockResolvedValue(new Map([['P-001', 12.5]]));
});

describe('S4-TST-03 report service', () => {
  it('returns Product Master List current prices and excludes deleted products', async () => {
    const report = await runReport(actorWith([REPORT_RIGHTS.productMaster]), 'product-master');

    expect(report.rows).toEqual([
      { prodcode: 'P-001', description: 'Widget', unit: 'each', price: '$12.50' },
      { prodcode: 'P-002', description: '—', unit: '—', price: '—' },
    ]);
    expect(currentPrices).toHaveBeenCalledWith('2026-03-31');
  });

  it('returns active employees and distinguishes separated employees in All Employees', async () => {
    const actor = actorWith([REPORT_RIGHTS.activeEmployees, REPORT_RIGHTS.allEmployees]);
    const active = await runReport(actor, 'active-employees');
    const all = await runReport(actor, 'all-employees');

    expect(active.rows.map((row) => row.empno)).toEqual(['E-001']);
    expect(all.rows.map((row) => [row.empno, row.status])).toEqual([
      ['E-001', 'Active'],
      ['E-002', 'Separated'],
    ]);
  });

  it('returns newest-first job history without reading salary when the salary right is absent', async () => {
    const actor = actorWith([REPORT_RIGHTS.jobHistory, 'View Job History']);
    const report = await runReport(actor, 'job-history', { empno: 'E-001' });
    const historyQuery = queryLog.find((query) => query.table === 'jobhistory');

    expect(report.rows).toEqual([
      { effdate: '2025-01-01', job: 'J-001 — Manager', department: 'D-001 — Sales' },
      { effdate: '2024-01-01', job: 'J-002 — Analyst', department: 'D-001 — Sales' },
    ]);
    expect(historyQuery.selection).toBe('effdate, jobcode, deptcode');
    expect(report.rows[0]).not.toHaveProperty('salary');
  });

  it('includes salary only when both job-history and salary rights are granted', async () => {
    const actor = actorWith([REPORT_RIGHTS.jobHistory, 'View Job History', 'View Salary (in Job History)']);
    const report = await runReport(actor, 'job-history', { empno: 'E-001' });
    const historyQuery = queryLog.find((query) => query.table === 'jobhistory');

    expect(historyQuery.selection).toBe('effdate, jobcode, deptcode, salary');
    expect(report.rows[0].salary).toContain('50,000.00');
    expect(report.rows).toHaveLength(2);
  });

  it('applies inclusive date bounds and Top N, and reconciles customer, product, and sale totals', async () => {
    const actor = actorWith([REPORT_RIGHTS.topCustomers, REPORT_RIGHTS.topProducts, REPORT_RIGHTS.topSales]);
    const params = { from: '2026-03-01', to: '2026-03-31', topn: '10' };
    const [customers, products, sales] = await Promise.all([
      runReport(actor, 'top-customers', params),
      runReport(actor, 'top-products', params),
      runReport(actor, 'top-sales', params),
    ]);
    const topOne = await Promise.all([
      runReport(actor, 'top-customers', { ...params, topn: '1' }),
      runReport(actor, 'top-products', { ...params, topn: '1' }),
      runReport(actor, 'top-sales', { ...params, topn: '1' }),
    ]);

    expect(customers.rows.map((row) => row.total)).toEqual(['₱250.00', '₱100.01']);
    expect(products.rows.map((row) => row.amount)).toEqual(['₱250.00', '₱100.01']);
    expect(sales.rows.map((row) => row.total)).toEqual(['₱250.00', '₱100.00', '₱0.01']);
    expect(customers.rows.reduce((sum, row) => sum + Number(row.total.replace(/[^\d.]/g, '')), 0)).toBeCloseTo(350.01);
    expect(products.rows.reduce((sum, row) => sum + Number(row.amount.replace(/[^\d.]/g, '')), 0)).toBeCloseTo(350.01);
    expect(sales.rows.reduce((sum, row) => sum + Number(row.total.replace(/[^\d.]/g, '')), 0)).toBeCloseTo(350.01);
    expect(topOne.map((report) => report.rows)).toHaveLength(3);
    expect(topOne.map((report) => report.rows)).toEqual([
      [expect.objectContaining({ custno: 'C-002', total: '₱250.00' })],
      [expect.objectContaining({ prodcode: 'P-002', amount: '₱250.00' })],
      [expect.objectContaining({ transno: 'T-002', total: '₱250.00' })],
    ]);
    expect(customers.range).toEqual({ from: '2026-03-01', to: '2026-03-31', topn: 10 });
    expect(queryLog.filter((query) => ['v_sales_totals', 'v_sales_line_amounts'].includes(query.table))
      .every((query) => query.filters.some(([op, column, value]) => op === 'gte' && column === 'salesdate' && value === params.from)
        && query.filters.some(([op, column, value]) => op === 'lte' && column === 'salesdate' && value === params.to))).toBe(true);
  });

  it('refuses invalid dates and Top N on the server before reading data', async () => {
    const actor = actorWith([REPORT_RIGHTS.topSales]);

    await expect(runReport(actor, 'top-sales', { from: '2026-02-30' })).rejects.toMatchObject({ status: 400, code: 'INVALID' });
    await expect(runReport(actor, 'top-sales', { from: '2026-04-01', to: '2026-03-01' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID',
    });
    await expect(runReport(actor, 'top-sales', { topn: '1001' })).rejects.toMatchObject({ status: 400, code: 'INVALID' });
    expect(supabaseAdmin.from).not.toHaveBeenCalled();
  });

  it.each(REPORTS)('refuses %s without its report-specific right before querying data', async (report) => {
    await expect(runReport(actorWith([]), report.key)).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(supabaseAdmin.from).not.toHaveBeenCalled();
  });

  it('also requires View Job History for the Employee Job History report', async () => {
    const actor = actorWith([REPORT_RIGHTS.jobHistory]);

    await expect(runReport(actor, 'job-history')).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(supabaseAdmin.from).not.toHaveBeenCalled();
  });

  it('shows only reports granted to the user', async () => {
    const actor = actorWith([REPORT_RIGHTS.topSales, REPORT_RIGHTS.jobHistory]);
    const tabs = await allowedReports(actor);

    expect(tabs.map((report) => report.key)).toEqual(['top-sales']);
  });
});
