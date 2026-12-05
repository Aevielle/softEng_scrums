// Audit log viewer (S4-DEV-08), pieces shared by the page, the API route, the service and the browser:
// the actions, the module names, the filter check and the page size. No server-only imports here.
import { checkRange } from '@/lib/reports/range';

/** Rows per page of the list. */
export const PAGE_SIZE = 25;

/** The values audit_log.action can hold (CHECK constraint in 006_s1_dba_06_audit_log.sql). */
export const AUDIT_ACTIONS = ['ADD', 'EDIT', 'DELETE', 'RESTORE'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** audit_log.table_name -> the module name shown in the Module column and its drop-down. */
export const AUDIT_MODULES: { table: string; label: string; one: string }[] = [
  { table: 'customer', label: 'Customers', one: 'Customer' },
  { table: 'product', label: 'Products', one: 'Product' },
  { table: 'pricehist', label: 'Price History', one: 'Price' },
  { table: 'employee', label: 'Employees', one: 'Employee' },
  { table: 'department', label: 'Departments', one: 'Department' },
  { table: 'job', label: 'Jobs', one: 'Job' },
  { table: 'jobhistory', label: 'Job History', one: 'Job history entry' },
  { table: 'sales', label: 'Sales', one: 'Sale' },
  { table: 'salesdetail', label: 'Sales Lines', one: 'Sale line' },
  { table: 'payment', label: 'Payments', one: 'Payment' },
  { table: 'app_user', label: 'Users', one: 'User account' },
  { table: 'user_permission', label: 'Rights', one: 'Right' },
  { table: 'change_request', label: 'Requests', one: 'Request' },
];

export const moduleLabel = (table: string) => AUDIT_MODULES.find((m) => m.table === table)?.label ?? table;
export const moduleOne = (table: string) => AUDIT_MODULES.find((m) => m.table === table)?.one ?? table;

/** What the browser sends / the server receives. All text, because a query string is untrusted. */
export type AuditFilterInput = {
  user?: string | null;
  module?: string | null;
  action?: string | null;
  from?: string | null;
  to?: string | null;
  q?: string | null;
  page?: string | null;
};

export type AuditFilters = {
  user: string; // app_user.user_id, or ''
  module: string; // audit_log.table_name, or ''
  action: string; // ADD | EDIT | DELETE | RESTORE, or ''
  from: string; // YYYY-MM-DD, or ''
  to: string;
  q: string;
  page: number;
};

export const EMPTY_FILTERS: AuditFilters = { user: '', module: '', action: '', from: '', to: '', q: '', page: 1 };

export type FilterCheck = { ok: true; value: AuditFilters } | { ok: false; field: keyof AuditFilters; message: string };

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Same rules in the browser (message next to the field) and on the server (400 for anything else). */
export function checkFilters(input: AuditFilterInput): FilterCheck {
  const user = clean(input.user);
  const module = clean(input.module);
  const action = clean(input.action).toUpperCase();
  const from = clean(input.from);
  const to = clean(input.to);
  // Characters that mean something inside a PostgREST filter are dropped from the search text.
  const q = clean(input.q).replace(/[,()*%\\"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const pageText = clean(input.page);

  if (user && !/^\d{1,9}$/.test(user)) return { ok: false, field: 'user', message: 'Choose a user from the list.' };
  if (module && !AUDIT_MODULES.some((m) => m.table === module)) return { ok: false, field: 'module', message: 'Choose a module from the list.' };
  if (action && !(AUDIT_ACTIONS as readonly string[]).includes(action)) return { ok: false, field: 'action', message: 'Choose an action from the list.' };

  const dates = checkRange({ from, to });
  if (!dates.ok && dates.field !== 'topn') return { ok: false, field: dates.field, message: dates.message };

  let page = 1;
  if (pageText) {
    if (!/^\d{1,6}$/.test(pageText) || Number(pageText) < 1) return { ok: false, field: 'page', message: 'That page does not exist.' };
    page = Number(pageText);
  }
  return { ok: true, value: { user, module, action, from, to, q, page } };
}

/** What one row of the list holds. Every cell is plain text, already worked out on the server. */
export type AuditRow = {
  id: number;
  at: string; // "2026-10-08 14:22" (Manila time)
  who: string; // "Marie Santos"
  role: string; // "Superadmin", or '' when the actor is not an account (the app itself)
  action: AuditAction | string;
  module: string; // "Payments"
  record: string; // "T-002"
  details: string; // "Soft-deleted Sale T-004 (Status changed Active → Inactive)"
};

export type AuditPage = {
  rows: AuditRow[];
  total: number;
  page: number;
  pages: number;
  filters: AuditFilters;
};

export type AuditUserOption = { id: string; label: string };
