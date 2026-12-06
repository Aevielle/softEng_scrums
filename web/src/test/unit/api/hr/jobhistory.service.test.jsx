jest.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: { from: jest.fn() },
}));
jest.mock('@/lib/auth/rights', () => ({
  hasRight: jest.fn(),
}));
jest.mock('@/lib/jobhistory/access', () => ({
  canSeeSalary: jest.fn(),
}));
jest.mock('@/lib/stamp', () => ({
  makeStamp: jest.fn(),
}));

import { supabaseAdmin } from '@/lib/supabase/admin';
import { hasRight } from '@/lib/auth/rights';
import { canSeeSalary } from '@/lib/jobhistory/access';
import { makeStamp } from '@/lib/stamp';
import { createHistory, deleteHistory, listHistory, updateHistory } from '@/lib/jobhistory/service';
import { currentEffdate, formatSalary } from '@/lib/jobhistory/filter';

const actor = { id: 1, role: 'admin', email: 'tester@example.invalid' };
const input = { effdate: '2025-02-01', jobcode: 'J-001', deptcode: 'D-001', salary: '45000.50' };
const employee = { data: { is_deleted: false }, error: null };
const job = { data: { jobcode: 'J-001' }, error: null };
const department = { data: { deptcode: 'D-001' }, error: null };
const noDuplicate = { count: 0, error: null };
const duplicate = { count: 1, error: null };

let responses;
let queryLog;

function makeQuery(table, result) {
  const entry = { table, calls: [] };
  queryLog.push(entry);
  const query = {};

  ['select', 'eq', 'order', 'insert', 'update'].forEach((method) => {
    query[method] = jest.fn((...args) => {
      entry.calls.push([method, ...args]);
      return query;
    });
  });
  query.maybeSingle = jest.fn(async () => result);
  query.single = jest.fn(async () => result);
  query.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);

  return query;
}

function queue(...results) {
  responses = results;
  supabaseAdmin.from.mockImplementation((table) => {
    const result = responses.shift();
    if (result === undefined) throw new Error(`Unexpected database query for ${table}`);
    return makeQuery(table, result);
  });
}

beforeEach(() => {
  responses = [];
  queryLog = [];
  jest.clearAllMocks();
  hasRight.mockResolvedValue(true);
  canSeeSalary.mockResolvedValue(true);
  makeStamp.mockImplementation((action, email) => `${action} ${email} 2026-12-06`);
});

describe('S3-TST-03 job-history service writes', () => {
  it('creates a history row with numeric salary and server-generated stamp/state', async () => {
    const saved = {
      effdate: input.effdate,
      jobcode: input.jobcode,
      deptcode: input.deptcode,
      salary: '45000.5',
      stamp: 'CREATED tester@example.invalid 2026-12-06',
      is_deleted: false,
    };
    queue(employee, job, department, noDuplicate, { data: saved, error: null });

    const result = await createHistory(actor, 'E-001', {
      ...input,
      empno: 'E-999',
      stamp: 'FORGED',
      is_deleted: true,
    });

    expect(result.entry).toMatchObject({
      effdate: input.effdate,
      salary: 45000.5,
      status: 'Active',
      stamp: 'CREATED tester@example.invalid 2026-12-06',
    });
    expect(formatSalary(result.entry.salary)).toContain('45,000.50');
    const insertQuery = queryLog.filter((query) => query.table === 'jobhistory').at(-1);
    expect(insertQuery.calls).toContainEqual([
      'insert',
      {
        empno: 'E-001',
        ...input,
        salary: 45000.5,
        stamp: 'CREATED tester@example.invalid 2026-12-06',
        is_deleted: false,
      },
    ]);
  });

  it('rejects a duplicate active effective date before inserting', async () => {
    queue(employee, job, department, duplicate);

    await expect(createHistory(actor, 'E-001', input)).rejects.toMatchObject({
      status: 409,
      code: 'DUPLICATE_DATE',
    });
    expect(queryLog.find((query) => query.table === 'jobhistory').calls.some(([method]) => method === 'insert')).toBe(false);
  });

  it('maps a concurrent duplicate insert to DUPLICATE_DATE', async () => {
    queue(
      employee,
      job,
      department,
      noDuplicate,
      {
        data: null,
        error: { code: '23505', message: 'duplicate key violates uq_jobhistory_active_empno_effdate' },
      }
    );

    await expect(createHistory(actor, 'E-001', input)).rejects.toMatchObject({
      status: 409,
      code: 'DUPLICATE_DATE',
    });
  });

  it('edits a row including its effective date and salary, with an EDITED stamp', async () => {
    const saved = {
      effdate: input.effdate,
      jobcode: input.jobcode,
      deptcode: input.deptcode,
      salary: '45000.5',
      stamp: 'EDITED tester@example.invalid 2026-12-06',
      is_deleted: false,
    };
    queue(employee, job, department, noDuplicate, { data: [saved], error: null });

    const result = await updateHistory(actor, 'E-001', '2025-01-01', input);

    expect(result.entry).toMatchObject({
      effdate: input.effdate,
      salary: 45000.5,
      status: 'Active',
      stamp: 'EDITED tester@example.invalid 2026-12-06',
    });
    const updateQuery = queryLog.filter((query) => query.table === 'jobhistory').at(-1);
    expect(updateQuery.calls).toContainEqual([
      'update',
      { ...input, salary: 45000.5, stamp: 'EDITED tester@example.invalid 2026-12-06' },
    ]);
  });

  it('rejects editing a row to another active row effective date without updating', async () => {
    queue(employee, job, department, duplicate);

    await expect(updateHistory(actor, 'E-001', '2025-01-01', input)).rejects.toMatchObject({
      status: 409,
      code: 'DUPLICATE_DATE',
    });
    expect(queryLog.find((query) => query.table === 'jobhistory').calls.some(([method]) => method === 'update')).toBe(false);
  });

  it('soft-deletes a row and returns its inactive status and DELETED stamp', async () => {
    const deleted = {
      effdate: '2025-02-01',
      jobcode: 'J-001',
      deptcode: 'D-001',
      salary: '45000.5',
      stamp: 'DELETED tester@example.invalid 2026-12-06',
      is_deleted: true,
    };
    queue(employee, { data: [deleted], error: null });

    const result = await deleteHistory(actor, 'E-001', deleted.effdate);

    expect(result.entry).toMatchObject({
      effdate: deleted.effdate,
      status: 'Inactive',
      stamp: 'DELETED tester@example.invalid 2026-12-06',
    });
    expect(queryLog.find((query) => query.table === 'jobhistory').calls).toContainEqual([
      'update',
      { is_deleted: true, stamp: 'DELETED tester@example.invalid 2026-12-06' },
    ]);
    expect(queryLog.find((query) => query.table === 'jobhistory').calls).toContainEqual(['eq', 'is_deleted', false]);
  });

  it('uses the newest active effective date as current and ignores deleted rows', async () => {
    const rows = [
      { effdate: '2025-02-01', jobcode: 'J-001', deptcode: 'D-001', salary: 45000, stamp: 'CREATED', is_deleted: false },
      { effdate: '2025-01-01', jobcode: 'J-002', deptcode: 'D-001', salary: 40000, stamp: 'CREATED', is_deleted: false },
      { effdate: '2025-03-01', jobcode: 'J-003', deptcode: 'D-002', salary: 50000, stamp: 'DELETED', is_deleted: true },
    ];
    queue(employee, { data: rows, error: null });

    const history = await listHistory(actor, 'E-001');

    expect(currentEffdate(history)).toBe('2025-02-01');
    expect(queryLog.find((query) => query.table === 'jobhistory').calls).toContainEqual([
      'order',
      'effdate',
      { ascending: false },
    ]);
  });
});
