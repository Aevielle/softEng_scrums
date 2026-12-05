jest.mock('@/lib/auth/guard', () => ({
  authorizeApi: jest.fn(),
}));
jest.mock('@/lib/auth/rights', () => ({
  rightsFor: jest.fn(),
  hasRight: jest.fn(),
}));
jest.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: { from: jest.fn() },
}));

const { authorizeApi } = require('@/lib/auth/guard');
const { hasRight, rightsFor } = require('@/lib/auth/rights');
const { supabaseAdmin } = require('@/lib/supabase/admin');
const { DEPARTMENT_RIGHTS } = require('@/lib/departments/rights');
const { JOB_RIGHTS } = require('@/lib/jobs/rights');
const { EMPLOYEE_RIGHTS } = require('@/lib/employees/rights');
const { JOBHISTORY_RIGHTS } = require('@/lib/jobhistory/rights');
const {
  authorizeDepartmentDelete,
  authorizeDepartmentRestore,
  authorizeDepartmentWrite,
} = require('@/lib/departments/http');
const {
  authorizeJobDelete,
  authorizeJobRestore,
  authorizeJobWrite,
} = require('@/lib/jobs/http');
const {
  authorizeEmployeeDelete,
  authorizeEmployeeRestore,
  authorizeEmployeeWrite,
} = require('@/lib/employees/http');
const {
  authorizeHistoryDelete,
  authorizeHistoryView,
  authorizeHistoryWrite,
} = require('@/lib/jobhistory/http');
const { canSeeSalary } = require('@/lib/jobhistory/access');
const { listHistory } = require('@/lib/jobhistory/service');

const request = () => new Request('http://localhost/api/hr', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: '{}',
});

function query(result) {
  const q = {};
  ['select', 'eq', 'order'].forEach((name) => {
    q[name] = jest.fn(() => q);
  });
  q.maybeSingle = jest.fn(() => q);
  q.then = (resolve) => resolve(result);
  return q;
}

function setupActor(role, grants = []) {
  const actor = { id: 12, role, email: `${role}@test.invalid` };
  authorizeApi.mockResolvedValue({ ok: true, user: actor });
  rightsFor.mockResolvedValue({
    has: (right) => role !== 'user' || grants.includes(right),
  });
  hasRight.mockImplementation(async (user, right) => user.role !== 'user' || grants.includes(right));
  return actor;
}

const rightCases = [
  { name: DEPARTMENT_RIGHTS.add, call: () => authorizeDepartmentWrite(request(), DEPARTMENT_RIGHTS.add) },
  { name: DEPARTMENT_RIGHTS.edit, call: () => authorizeDepartmentWrite(request(), DEPARTMENT_RIGHTS.edit) },
  { name: DEPARTMENT_RIGHTS.delete, call: () => authorizeDepartmentDelete() },
  { name: JOB_RIGHTS.add, call: () => authorizeJobWrite(request(), JOB_RIGHTS.add) },
  { name: JOB_RIGHTS.edit, call: () => authorizeJobWrite(request(), JOB_RIGHTS.edit) },
  { name: JOB_RIGHTS.delete, call: () => authorizeJobDelete() },
  { name: EMPLOYEE_RIGHTS.add, call: () => authorizeEmployeeWrite(request(), EMPLOYEE_RIGHTS.add) },
  { name: EMPLOYEE_RIGHTS.edit, call: () => authorizeEmployeeWrite(request(), EMPLOYEE_RIGHTS.edit) },
  { name: EMPLOYEE_RIGHTS.delete, call: () => authorizeEmployeeDelete(EMPLOYEE_RIGHTS.delete) },
  { name: JOBHISTORY_RIGHTS.view, call: () => authorizeHistoryView() },
  { name: JOBHISTORY_RIGHTS.add, call: () => authorizeHistoryWrite(request(), JOBHISTORY_RIGHTS.add) },
  { name: JOBHISTORY_RIGHTS.edit, call: () => authorizeHistoryWrite(request(), JOBHISTORY_RIGHTS.edit) },
  { name: JOBHISTORY_RIGHTS.delete, call: () => authorizeHistoryDelete() },
];

const restoreCases = [
  { name: 'department', call: () => authorizeDepartmentRestore(request()) },
  { name: 'job', call: () => authorizeJobRestore(request()) },
  { name: 'employee', call: () => authorizeEmployeeRestore(request()) },
];

describe('S3-TST-04 HR per-right server authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe.each(rightCases)('$name', ({ name, call }) => {
    it.each(['superadmin', 'admin'])('allows %s', async (role) => {
      setupActor(role);
      expect((await call()).ok).toBe(true);
    });

    it('allows a User who has this exact right', async () => {
      setupActor('user', [name]);
      expect((await call()).ok).toBe(true);
    });

    it('refuses a User who lacks this right with 403 FORBIDDEN', async () => {
      setupActor('user');
      const gate = await call();
      expect(gate.ok).toBe(false);
      if (!gate.ok) {
        expect(gate.response.status).toBe(403);
        expect(await gate.response.json()).toMatchObject({ code: 'FORBIDDEN' });
      }
    });
  });

  describe.each(restoreCases)('$name restore', ({ call }) => {
    it.each(['superadmin', 'admin'])('allows %s', async (role) => {
      setupActor(role);
      expect((await call()).ok).toBe(true);
    });

    it('refuses a User even if all per-action rights are granted', async () => {
      setupActor('user', [
        DEPARTMENT_RIGHTS.add, DEPARTMENT_RIGHTS.edit, DEPARTMENT_RIGHTS.delete,
        JOB_RIGHTS.add, JOB_RIGHTS.edit, JOB_RIGHTS.delete,
        EMPLOYEE_RIGHTS.add, EMPLOYEE_RIGHTS.edit, EMPLOYEE_RIGHTS.delete,
      ]);
      const gate = await call();
      expect(gate.ok).toBe(false);
      if (!gate.ok) expect(gate.response.status).toBe(403);
    });
  });

  it('fails closed when the caller has no HR module access', async () => {
    const response = new Response(JSON.stringify({ code: 'FORBIDDEN' }), { status: 403 });
    authorizeApi.mockResolvedValue({ ok: false, response });
    const gate = await authorizeHistoryView();
    expect(gate.ok).toBe(false);
    expect(rightsFor).not.toHaveBeenCalled();
  });

  it('requires both View Job History and View Salary before exposing salary', async () => {
    const actor = setupActor('user', [JOBHISTORY_RIGHTS.salary]);
    expect(await canSeeSalary(actor)).toBe(false);

    setupActor('user', [JOBHISTORY_RIGHTS.view, JOBHISTORY_RIGHTS.salary]);
    expect(await canSeeSalary(actor)).toBe(true);
  });

  it('does not select or return salary when a User has view but not salary permission', async () => {
    const actor = setupActor('user', [JOBHISTORY_RIGHTS.view]);
    const employeeQuery = query({ data: { is_deleted: false }, error: null });
    const historyQuery = query({
      data: [{ effdate: '2024-01-01', jobcode: 'J001', deptcode: 'D01', stamp: 'CREATED test', is_deleted: false }],
      error: null,
    });
    supabaseAdmin.from.mockReturnValueOnce(employeeQuery).mockReturnValueOnce(historyQuery);

    const rows = await listHistory(actor, 'E-001');

    expect(historyQuery.select).toHaveBeenCalledWith('effdate, jobcode, deptcode');
    expect(rows[0]).not.toHaveProperty('salary');
  });
});
