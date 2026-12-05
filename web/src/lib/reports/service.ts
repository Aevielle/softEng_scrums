import { supabaseAdmin } from '@/lib/supabase/admin';
import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight, rightsFor } from '@/lib/auth/rights';
import { canSeeSalary, canViewHistory } from '@/lib/jobhistory/access';
import { formatSalary } from '@/lib/jobhistory/filter';
import { JOBHISTORY_RIGHTS } from '@/lib/jobhistory/rights';
import { today } from '@/lib/products/common';
import { formatPrice } from '@/lib/products/filter';
import { currentPrices } from '@/lib/products/prices-service';
import { ServiceError } from '@/lib/users/service';
import {
  findReport,
  REPORTS,
  type ReportColumn,
  type ReportDef,
  type ReportKey,
  type ReportResult,
  type ReportRow,
} from './rights';

// S4-DEV-04: the four reports of part 1. Each one repeats the matching query of Geliz's S4-DBA-03
// (see "Database Setup Instructions"), so the rows are the same ones the SQL returns:
//   - soft-deleted rows are left out: COALESCE(is_deleted, false) = false  ->  NOT_DELETED below
//   - same ORDER BY as the SQL (product code, employee number, employee then newest effective date first)
// Who may open a report is decided HERE, on the server (the page only hides tabs): the report's own right, and for
// Employee Job History also "View Job History" (S3-DEV-08). Salaries need "View Salary (in Job History)" on top of that.

/** PostgREST version of COALESCE(is_deleted, false) = false: a NULL flag counts as "not deleted", like the SQL. */
const NOT_DELETED = 'is_deleted.is.null,is_deleted.eq.false';

const PAGE = 1000; // Supabase returns at most 1000 rows per request

// Turns a Supabase error object into a normal Error, so the overlay shows the real code and message.
const asError = (e: { message?: string; code?: string; details?: string }) =>
  new Error(`[${e.code ?? '?'}] ${e.message ?? 'Database error'}${e.details ? ` (${e.details})` : ''}`);

/** Reads every row, a page at a time, so a report is never cut off at 1000 rows. */
async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message?: string; code?: string; details?: string } | null }>
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw asError(error);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

const dash = (v: string | null | undefined) => (v && String(v).trim() ? String(v) : '—');

// ---------------------------------------------------------------------------
// Rights
// ---------------------------------------------------------------------------

const forbidden = (message: string) => new ServiceError(403, 'FORBIDDEN', message, 'Not allowed');

/** Right needed by this report. Employee Job History follows the "View Job History" right as well (S3-DEV-08). */
async function requireReportRight(actor: CurrentUser, def: ReportDef) {
  if (!(await hasRight(actor, def.right))) {
    throw forbidden(`You need the "${def.right}" right to open this report.`);
  }
  if (def.key === 'job-history' && !(await canViewHistory(actor))) {
    throw forbidden(`You need the "${JOBHISTORY_RIGHTS.view}" right to open this report.`);
  }
}

/** The reports this person may open (tabs of the Reports page). Fails closed: no right, no tab. */
export async function allowedReports(actor: CurrentUser): Promise<ReportDef[]> {
  const rights = await rightsFor(actor);
  const viewHistory = await canViewHistory(actor);
  return REPORTS.filter((r) => rights.has(r.right) && (r.key !== 'job-history' || viewHistory));
}

// ---------------------------------------------------------------------------
// The four reports
// ---------------------------------------------------------------------------

/** Product Master List: every active product with the price in force today. */
async function productMaster(): Promise<{ columns: ReportColumn[]; rows: ReportRow[] }> {
  const products = await fetchAll<{ prodcode: string; description: string | null; unit: string | null }>((from, to) =>
    supabaseAdmin
      .from('product')
      .select('prodcode, description, unit')
      .or(NOT_DELETED)
      .order('prodcode', { ascending: true })
      .range(from, to)
  );
  // Same "current price" the Products page shows (latest ACTIVE price on or before today; no price = a dash).
  const prices = await currentPrices(today());

  return {
    columns: [
      { key: 'prodcode', label: 'Prod Code', kind: 'code' },
      { key: 'description', label: 'Description' },
      { key: 'unit', label: 'Unit' },
      { key: 'price', label: 'Current Price', kind: 'money' },
    ],
    rows: products.map((p) => ({
      prodcode: p.prodcode,
      description: dash(p.description),
      unit: dash(p.unit),
      price: formatPrice(prices.get(p.prodcode) ?? null),
    })),
  };
}

type DbEmployee = {
  empno: string;
  lastname: string | null;
  firstname: string | null;
  gender: string | null;
  birthdate: string | null;
  hiredate: string | null;
  sepdate: string | null;
};
const EMPLOYEE_COLUMNS = 'empno, lastname, firstname, gender, birthdate, hiredate, sepdate';

const employeeColumns: ReportColumn[] = [
  { key: 'empno', label: 'Emp No', kind: 'code' },
  { key: 'lastname', label: 'Last Name' },
  { key: 'firstname', label: 'First Name' },
  { key: 'gender', label: 'Gender' },
  { key: 'birthdate', label: 'Birth Date', kind: 'date' },
  { key: 'hiredate', label: 'Hire Date', kind: 'date' },
];

const employeeCells = (e: DbEmployee): ReportRow => ({
  empno: e.empno,
  lastname: dash(e.lastname),
  firstname: dash(e.firstname),
  gender: dash(e.gender),
  birthdate: dash(e.birthdate), // DATE columns arrive as "YYYY-MM-DD" text and are shown as-is (no time-zone shift)
  hiredate: dash(e.hiredate),
});

/** Active Employees: not deleted and no separation date. */
async function activeEmployees(): Promise<{ columns: ReportColumn[]; rows: ReportRow[] }> {
  const list = await fetchAll<DbEmployee>((from, to) =>
    supabaseAdmin
      .from('employee')
      .select(EMPLOYEE_COLUMNS)
      .or(NOT_DELETED)
      .is('sepdate', null)
      .order('empno', { ascending: true })
      .range(from, to)
  );
  return { columns: employeeColumns, rows: list.map(employeeCells) };
}

/** All Employees: every employee that is not deleted, separated ones included, with Active / Separated. */
async function allEmployees(): Promise<{ columns: ReportColumn[]; rows: ReportRow[] }> {
  const list = await fetchAll<DbEmployee>((from, to) =>
    supabaseAdmin
      .from('employee')
      .select(EMPLOYEE_COLUMNS)
      .or(NOT_DELETED)
      .order('empno', { ascending: true })
      .range(from, to)
  );
  return {
    columns: [...employeeColumns, { key: 'sepdate', label: 'Sep Date', kind: 'date' }, { key: 'status', label: 'Status', kind: 'status' }],
    rows: list.map((e) => ({
      ...employeeCells(e),
      sepdate: dash(e.sepdate),
      status: e.sepdate ? 'Separated' : 'Active', // same CASE as the SQL: no separation date = Active
    })),
  };
}

/**
 * Employee Job History for ONE employee, newest effective date first. The chosen employee must exist and not be deleted
 * (a deleted employee is "not found", as in the SQL). Job and department show as "J-001 — Software Engineer"; a job or
 * department that was deleted since shows its code only (the SQL joins only active ones). The Salary column exists only
 * with "View Salary (in Job History)": without it the salary is not even read from the database.
 */
async function jobHistory(actor: CurrentUser, empnoParam: string | null) {
  const employees = await fetchAll<{ empno: string; lastname: string | null; firstname: string | null }>((from, to) =>
    supabaseAdmin
      .from('employee')
      .select('empno, lastname, firstname')
      .or(NOT_DELETED)
      .order('empno', { ascending: true })
      .range(from, to)
  );
  const name = (e: { lastname: string | null; firstname: string | null }) =>
    [e.firstname, e.lastname].filter((s) => s && s.trim()).join(' ') || '—';
  const options = employees.map((e) => ({ empno: e.empno, label: `${e.empno} — ${name(e)}` }));

  // No employee chosen yet (the first time the tab opens): start with the first one, like the mockup.
  const empno = empnoParam?.trim() || options[0]?.empno;
  const showSalary = await canSeeSalary(actor);
  const columns: ReportColumn[] = [
    { key: 'effdate', label: 'Eff Date', kind: 'date' },
    { key: 'job', label: 'Job' },
    { key: 'department', label: 'Department' },
    ...(showSalary ? [{ key: 'salary', label: 'Salary', kind: 'money' as const }] : []),
  ];

  if (!empno) return { columns, rows: [], employees: options, empno: undefined };
  if (!options.some((o) => o.empno === empno)) {
    throw new ServiceError(404, 'NOT_FOUND', 'That employee no longer exists.', 'Not found');
  }

  const history = await fetchAll<{ effdate: string; jobcode: string; deptcode: string; salary?: number | string }>((from, to) =>
    supabaseAdmin
      .from('jobhistory')
      .select(showSalary ? 'effdate, jobcode, deptcode, salary' : 'effdate, jobcode, deptcode')
      .eq('empno', empno)
      .or(NOT_DELETED)
      .order('effdate', { ascending: false })
      .range(from, to)
  );

  const [jobs, depts] = await Promise.all([
    supabaseAdmin.from('job').select('jobcode, jobdesc').or(NOT_DELETED),
    supabaseAdmin.from('department').select('deptcode, deptname').or(NOT_DELETED),
  ]);
  if (jobs.error) throw asError(jobs.error);
  if (depts.error) throw asError(depts.error);
  const jobDesc = new Map((jobs.data ?? []).map((j) => [String(j.jobcode), j.jobdesc as string | null]));
  const deptName = new Map((depts.data ?? []).map((d) => [String(d.deptcode), d.deptname as string | null]));
  const label = (code: string, text: string | null | undefined) => (text && text.trim() ? `${code} — ${text}` : code);

  const rows: ReportRow[] = history.map((h) => ({
    effdate: dash(h.effdate),
    job: label(h.jobcode, jobDesc.get(h.jobcode)),
    department: label(h.deptcode, deptName.get(h.deptcode)),
    ...(showSalary ? { salary: formatSalary(Number(h.salary)) } : {}),
  }));

  return { columns, rows, employees: options, empno };
}

// ---------------------------------------------------------------------------
// Entry point used by the Reports page and GET /api/reports/[report]
// ---------------------------------------------------------------------------

export type ReportParams = { empno?: string | null };

export async function runReport(actor: CurrentUser, key: string, params: ReportParams = {}): Promise<ReportResult> {
  const def = findReport(key);
  if (!def) throw new ServiceError(404, 'NOT_FOUND', 'That report does not exist.', 'Not found');

  // Checked again here (the route and the page check too), so a future caller of this function cannot skip it.
  await requireReportRight(actor, def);

  const base = { key: def.key as ReportKey, title: def.title, note: def.note };
  switch (def.key) {
    case 'product-master':
      return { ...base, ...(await productMaster()) };
    case 'active-employees':
      return { ...base, ...(await activeEmployees()) };
    case 'all-employees':
      return { ...base, ...(await allEmployees()) };
    case 'job-history':
      return { ...base, ...(await jobHistory(actor, params.empno ?? null)) };
  }
}
