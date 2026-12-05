import { supabaseAdmin } from '@/lib/supabase/admin';
import type { CurrentUser } from '@/lib/auth/permissions';
import { ROLE_LABEL, normalizeRole } from '@/lib/auth/permissions';
import { ServiceError } from '@/lib/users/service';
import {
  checkFilters,
  moduleLabel,
  moduleOne,
  PAGE_SIZE,
  type AuditFilterInput,
  type AuditPage,
  type AuditRow,
  type AuditUserOption,
} from './filters';

// S4-DEV-08: the audit log viewer. SUPERADMIN ONLY.
//
// Rows come from Geliz's get_audit_logs() (S4-DBA-04, migration 021), which already filters by user and action and
// sorts newest first. Module, date range, search and paging are added here on top of its result.
//   - Who: the account (audit_log.user_id -> app_user). audit_log.action_by is only the database role or "app".
//   - Dates are whole days in MANILA time, the same zone the rows are shown in and the Stamp column uses, so a row
//     shown as "2026-10-01 00:30" is found by From = 2026-10-01.
//   - Nothing raw leaves the server: the browser only gets a text summary per row. Old / new values are never sent, and
//     the value of a password / hash / token field is never written into a summary, even as "changed from ... to ...".

const asError = (e: { message?: string; code?: string }) => new Error(`[${e.code ?? '?'}] ${e.message ?? 'Database error'}`);

/** The one rule of this module, enforced by the route AND here, so a future caller cannot skip it. */
export function requireSuperadmin(actor: Pick<CurrentUser, 'role'>) {
  if (actor.role !== 'superadmin') {
    throw new ServiceError(403, 'FORBIDDEN', 'Only the Superadmin can open the audit log.', 'Not allowed');
  }
}

const MANILA_OFFSET = '+08:00'; // Asia/Manila has no daylight saving time

/** Start of a Manila day, as an exact moment (ISO, UTC). */
const dayStart = (ymd: string) => new Date(`${ymd}T00:00:00${MANILA_OFFSET}`).toISOString();
/** Start of the day AFTER ymd (the end of the range is "before this"). */
const dayAfter = (ymd: string) => new Date(new Date(`${ymd}T00:00:00${MANILA_OFFSET}`).getTime() + 86_400_000).toISOString();

/** "2026-10-08 14:22" in Manila time, whatever time zone the server runs in. */
function stamp(iso: string): string {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${g('year')}-${g('month')}-${g('day')} ${g('hour')}:${g('minute')}`;
}

// ---------------------------------------------------------------------------
// Row text
// ---------------------------------------------------------------------------

type Json = Record<string, unknown> | null;
type DbRow = {
  audit_id: number;
  user_id: number | null;
  action_by: string | null;
  action: string;
  table_name: string;
  record_identifier: string | null;
  raw_record_key: string | null;
  old_values: Json;
  new_values: Json;
  action_at: string;
};
type Person = { name: string; role: string };

const SENSITIVE = /pass|hash|token|secret|salt/i;
/** Columns that change on every edit and say nothing useful: left out of "changed fields". */
const NOISE = new Set(['stamp', 'updated_at', 'deleted_at', 'granted_at', 'is_deleted']);

const show = (v: unknown) => {
  if (v === null || v === undefined || v === '') return '(empty)';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return s.length > 40 ? `${s.slice(0, 37)}...` : s;
};

const deletedFlag = (j: Json) => (j && 'is_deleted' in j ? !!j.is_deleted : null);

/** One sentence for the "Audit Details" column, like "Soft-deleted Sale T-004 (Status changed Active → Inactive)". */
function describe(r: DbRow, people: Map<number, Person>): string {
  const one = moduleOne(r.table_name);
  const id = r.record_identifier ? ` ${r.record_identifier}` : '';
  const o = r.old_values;
  const n = r.new_values;
  const v = (n ?? o ?? {}) as Record<string, unknown>;

  // A right ticked or unticked in the Rights dialog.
  if (r.table_name === 'user_permission') {
    const target = people.get(Number(v.user_id))?.name || `user ${v.user_id ?? '?'}`;
    const right = v.right_name ? `"${String(v.right_name)}"` : 'a right';
    if (r.action === 'ADD') return `Granted ${right} to ${target}`;
    if (r.action === 'RESTORE') return `Granted ${right} to ${target} again`;
    if (r.action === 'DELETE') return `Removed ${right} from ${target}`;
  }

  // A change request (profile / role / access) and the Superadmin's answer.
  if (r.table_name === 'change_request') {
    const kind = v.kind ? `${String(v.kind)} ` : '';
    if (r.action === 'ADD') return `Sent a ${kind}change request`;
    const status = n && typeof n.status === 'string' ? n.status : 'updated';
    return `Request ${status}${id ? ` (${r.record_identifier})` : ''}`;
  }

  if (r.action === 'ADD') return `Added ${one}${id}`;
  if (r.action === 'DELETE') return `Deleted ${one}${id}`;
  if (r.action === 'RESTORE') return `Restored ${one}${id}`;

  // EDIT: a soft delete / restore is an update of is_deleted; anything else lists what changed.
  const was = deletedFlag(o);
  const now = deletedFlag(n);
  if (was === false && now === true) return `Soft-deleted ${one}${id} (Status changed Active → Inactive)`;
  if (was === true && now === false) return `Restored ${one}${id} (Status changed Inactive → Active)`;

  if (r.table_name === 'app_user' && o && n && o.account_status !== n.account_status) {
    return `Changed account${id} status: ${show(o.account_status)} → ${show(n.account_status)}`;
  }

  const keys = new Set([...Object.keys(o ?? {}), ...Object.keys(n ?? {})]);
  const changed = [...keys].filter((k) => !NOISE.has(k) && JSON.stringify(o?.[k] ?? null) !== JSON.stringify(n?.[k] ?? null));
  if (!changed.length) return `Edited ${one}${id}`;
  const parts = changed.slice(0, 3).map((k) => (SENSITIVE.test(k) ? `${k} (changed)` : `${k}: ${show(o?.[k])} → ${show(n?.[k])}`));
  const more = changed.length > 3 ? ` (+${changed.length - 3} more)` : '';
  return `Edited ${one}${id}: ${parts.join('; ')}${more}`;
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

type DbUser = { user_id: number; first_name: string | null; last_name: string | null; role: { role_name: string | null } | { role_name: string | null }[] | null };

const personOf = (u: DbUser): Person => {
  const role = Array.isArray(u.role) ? u.role[0] : u.role;
  return {
    name: `${u.first_name ?? ''} ${u.last_name ?? ''}`.replace(/\s+/g, ' ').trim() || `User ${u.user_id}`,
    role: ROLE_LABEL[normalizeRole(role?.role_name)],
  };
};

async function peopleByIds(ids: number[]): Promise<Map<number, Person>> {
  const map = new Map<number, Person>();
  if (!ids.length) return map;
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .select('user_id, first_name, last_name, role:role_id(role_name)')
    .in('user_id', ids);
  if (error) throw asError(error);
  for (const u of (data ?? []) as unknown as DbUser[]) map.set(u.user_id, personOf(u));
  return map;
}

/** The "User" drop-down: every account, so a blocked or declined person's history can still be looked up. */
export async function auditUserOptions(actor: Pick<CurrentUser, 'role'>): Promise<AuditUserOption[]> {
  requireSuperadmin(actor);
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .select('user_id, first_name, last_name, role:role_id(role_name)')
    .order('first_name', { ascending: true })
    .order('user_id', { ascending: true })
    .limit(1000);
  if (error) throw asError(error);
  return ((data ?? []) as unknown as DbUser[]).map((u) => {
    const p = personOf(u);
    return { id: String(u.user_id), label: `${p.name} (${p.role})` };
  });
}

// ---------------------------------------------------------------------------
// The list
// ---------------------------------------------------------------------------

export async function listAudit(actor: Pick<CurrentUser, 'role'>, input: AuditFilterInput): Promise<AuditPage> {
  requireSuperadmin(actor);

  const check = checkFilters(input);
  if (!check.ok) throw new ServiceError(400, 'INVALID', check.message, 'Wrong Value', [check.field]);
  const f = check.value;

  // User and action go to Geliz's function exactly as S4-DBA-04 defines them (user_id, or a name part of action_by).
  let q = supabaseAdmin.rpc(
    'get_audit_logs',
    { p_user: f.user || null, p_from_date: null, p_to_date: null, p_action: f.action || null },
    { count: 'exact' }
  );
  if (f.module) q = q.eq('table_name', f.module);
  if (f.from) q = q.gte('action_at', dayStart(f.from));
  if (f.to) q = q.lt('action_at', dayAfter(f.to));
  if (f.q) {
    const s = `%${f.q}%`;
    q = q.or(`record_identifier.ilike.${s},raw_record_key.ilike.${s},table_name.ilike.${s},action_by.ilike.${s}`);
  }

  const from = (f.page - 1) * PAGE_SIZE;
  const { data, error, count } = await q
    .order('action_at', { ascending: false })
    .order('audit_id', { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (error) throw asError(error);

  const rows = (data ?? []) as unknown as DbRow[];
  const total = count ?? rows.length;

  // Names for the accounts that acted, and for the accounts a rights change was about.
  const ids = new Set<number>();
  for (const r of rows) {
    if (r.user_id != null) ids.add(r.user_id);
    const target = Number((r.new_values ?? r.old_values)?.user_id);
    if (r.table_name === 'user_permission' && Number.isInteger(target)) ids.add(target);
  }
  const people = await peopleByIds([...ids]);

  const out: AuditRow[] = rows.map((r) => {
    const who = r.user_id != null ? people.get(r.user_id) : undefined;
    return {
      id: Number(r.audit_id),
      at: stamp(r.action_at),
      who: who?.name ?? (r.action_by && r.action_by !== 'app' ? r.action_by : 'System'),
      role: who?.role ?? '',
      action: r.action,
      module: moduleLabel(r.table_name),
      record: r.record_identifier || '—',
      details: describe(r, people),
    };
  });

  return { rows: out, total, page: f.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), filters: f };
}
