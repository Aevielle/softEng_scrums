import { randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import bcrypt from 'bcryptjs';
import { validatePassword } from '@/lib/auth/password';
import { grantDefaultRights } from '@/lib/auth/default-rights';
import { normalizeRole, type CurrentUser } from '@/lib/auth/permissions';
import { assignableRoles, canManage, canSee, sortUsers, type Role } from './rules';
import { validateUserInput } from './validation';

// ---------------------------------------------------------------------------
// Same hashing as the Register route (bcryptjs, 12 rounds, column password_hash).
const BCRYPT_ROUNDS = 12;
// The one column I could not confirm: whichever app_user column feeds `session.mustChange`, so a new
// user is sent to /set-password at first sign-in. Set to null to skip it if you have no such column.
const MUST_CHANGE_COLUMN: string | null = 'must_change_password';
// ---------------------------------------------------------------------------

const SELECT = 'user_id, first_name, last_name, email, is_blocked, account_status, role:role_id(role_name)';

export type UserRow = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  blocked: boolean;
  status: string; // 'Active' | 'Blocked' | other account_status
};

type DbRow = {
  user_id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  is_blocked: boolean | null;
  account_status: string | null;
  role: { role_name: string } | { role_name: string }[] | null;
};

export class ServiceError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public title?: string,
    public fields?: string[]
  ) {
    super(message);
  }
}

/** Turns anything thrown by the service into the JSON the browser expects. */
export function fail(e: unknown) {
  if (e instanceof ServiceError) {
    return NextResponse.json(
      { code: e.code, title: e.title, message: e.message, fields: e.fields },
      { status: e.status }
    );
  }
  console.error('[users] unexpected error:', e);
  return NextResponse.json({ code: 'SERVER_ERROR', message: 'Something went wrong. Please try again.' }, { status: 500 });
}

function toRow(r: DbRow): UserRow {
  const roleObj = Array.isArray(r.role) ? r.role[0] : r.role;
  const blocked = !!r.is_blocked;
  const status = r.account_status ?? 'active';
  // A request that was declined: status 'declined', or (when the database has no such status) Pending + Blocked.
  const declined = status.toLowerCase() === 'declined' || (status.toLowerCase() === 'pending' && blocked);
  return {
    id: r.user_id,
    firstName: r.first_name ?? '',
    lastName: r.last_name ?? '',
    email: r.email,
    role: normalizeRole(roleObj?.role_name),
    blocked,
    status: declined ? 'Declined' : blocked ? 'Blocked' : status.charAt(0).toUpperCase() + status.slice(1),
  };
}

type Actor = Pick<CurrentUser, 'id' | 'role'>;

/** Every account this person is allowed to see (Admins never get Superadmin rows). */
export async function listUsers(actor: Actor): Promise<UserRow[]> {
  const { data, error } = await supabaseAdmin.from('app_user').select(SELECT);
  if (error) {
    console.error('[users] list failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not load users.');
  }
  const rows = ((data ?? []) as unknown as DbRow[]).map(toRow);
  return sortUsers(rows.filter((r) => canSee({ id: actor.id, role: actor.role }, r)));
}

/** One account. A Superadmin account looks like it does not exist to an Admin (404, not 403). */
async function getTarget(actor: Actor, id: number): Promise<UserRow> {
  if (!Number.isInteger(id)) throw new ServiceError(404, 'NOT_FOUND', 'User not found.');
  const { data, error } = await supabaseAdmin.from('app_user').select(SELECT).eq('user_id', id).maybeSingle();
  if (error) {
    console.error('[users] lookup failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not load the user.');
  }
  if (!data) throw new ServiceError(404, 'NOT_FOUND', 'User not found.');
  const row = toRow(data as unknown as DbRow);
  if (!canSee({ id: actor.id, role: actor.role }, row)) throw new ServiceError(404, 'NOT_FOUND', 'User not found.');
  return row;
}

async function roleIdFor(role: Role): Promise<number> {
  const { data, error } = await supabaseAdmin.from('role').select('role_id, role_name');
  if (error) {
    console.error('[users] role lookup failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not look up roles.');
  }
  const hit = (data ?? []).find((r) => normalizeRole(r.role_name) === role);
  if (!hit) throw new ServiceError(500, 'SERVER_ERROR', `Role "${role}" does not exist in the role table.`);
  return hit.role_id as number;
}

async function emailTaken(email: string, exceptId?: number): Promise<boolean> {
  let q = supabaseAdmin.from('app_user').select('user_id').eq('email', email).limit(1);
  if (exceptId !== undefined) q = q.neq('user_id', exceptId);
  const { data, error } = await q;
  if (error) {
    console.error('[users] email check failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not check the email.');
  }
  return (data?.length ?? 0) > 0;
}

const EMAIL_USED = () =>
  new ServiceError(409, 'EMAIL_USED', 'That email is already registered.', 'Email already used', ['email']);

/** S1-DEV-06: the database trigger refuses to remove, block or demote the last active Superadmin. Show why. */
const LAST_SUPERADMIN = () =>
  new ServiceError(
    409,
    'LAST_SUPERADMIN',
    'This is the last remaining Superadmin. It cannot be blocked or demoted. Make another user a Superadmin first.',
    'Last Superadmin'
  );

function throwIfLastSuperadmin(error: { message?: string } | null) {
  if (error?.message?.includes('LAST_SUPERADMIN')) throw LAST_SUPERADMIN();
}

/**
 * App-level guard (works without the DB trigger): call before blocking or demoting `target`.
 * Refuses when `target` is the only active, unblocked Superadmin.
 */
async function assertNotLastSuperadmin(target: UserRow) {
  if (target.role !== 'superadmin' || target.blocked || target.status !== 'Active') return;
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .select('user_id, is_blocked, account_status, role:role_id(role_name)')
    .neq('user_id', target.id);
  if (error) {
    console.error('[users] superadmin count failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not check the Superadmin accounts.');
  }
  const others = ((data ?? []) as unknown as DbRow[]).filter((r) => {
    const roleObj = Array.isArray(r.role) ? r.role[0] : r.role;
    return normalizeRole(roleObj?.role_name) === 'superadmin' && !r.is_blocked && (r.account_status ?? 'active') === 'active';
  });
  if (others.length === 0) throw LAST_SUPERADMIN();
}

function checked(input: Record<string, unknown>) {
  const v = validateUserInput(input);
  if (!v.ok) throw new ServiceError(400, 'INVALID', v.error.message, v.error.title, v.error.fields);
  return v.value;
}

function parseRole(raw: unknown): Role | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const r = String(raw).toLowerCase();
  if (r !== 'user' && r !== 'admin' && r !== 'superadmin') {
    throw new ServiceError(400, 'INVALID', 'Choose a valid role.', 'Wrong Role', ['role']);
  }
  return r;
}

/**
 * 14 characters with an uppercase letter, a lowercase letter, a number and a special character
 * (the rule the set-password page and the server enforce), no look-alike characters.
 * Checked against validatePassword before it is used.
 */
function temporaryPassword(): string {
  const LOWER = 'abcdefghjkmnpqrstuvwxyz';
  const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const D = '23456789';
  const S = '!@#$%&*?';
  const all = LOWER + UPPER + D + S;
  const pick = (s: string) => s[randomInt(s.length)];
  for (let attempt = 0; attempt < 10; attempt++) {
    const chars = [pick(LOWER), pick(UPPER), pick(D), pick(S)];
    while (chars.length < 14) chars.push(pick(all));
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const pw = chars.join('');
    if (!validatePassword(pw)) return pw; // validatePassword returns an error message, or nothing when fine
  }
  throw new ServiceError(500, 'SERVER_ERROR', 'Could not generate a temporary password.');
}

export async function createUser(actor: Actor, input: Record<string, unknown>) {
  const value = checked(input);
  const role = parseRole(input.role) ?? 'user';

  // An Admin can only create Users. Checked here, not just by greying out the dropdown.
  if (!assignableRoles({ id: actor.id, role: actor.role }).includes(role)) {
    throw new ServiceError(403, 'FORBIDDEN', 'Only a Superadmin can create Admin or Superadmin accounts.');
  }
  // Bug #268: these three used to run one after another (two database round trips, then a 12-round hash).
  // They do not depend on each other, so they run together and Add User answers sooner.
  const password = temporaryPassword();
  const [taken, roleId, passwordHash] = await Promise.all([
    emailTaken(value.email),
    roleIdFor(role),
    bcrypt.hash(password, BCRYPT_ROUNDS),
  ]);
  if (taken) throw EMAIL_USED();

  const { data, error } = await supabaseAdmin
    .from('app_user')
    .insert({
      first_name: value.firstName,
      last_name: value.lastName,
      email: value.email,
      role_id: roleId,
      account_status: 'active',
      is_blocked: false,
      password_hash: passwordHash,
      ...(MUST_CHANGE_COLUMN ? { [MUST_CHANGE_COLUMN]: true } : {}),
    })
    .select(SELECT)
    .single();

  if (error) {
    if (error.code === '23505') throw EMAIL_USED(); // unique constraint: someone else just used it
    console.error('[users] insert failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not create the user.');
  }
  const created = toRow(data as unknown as DbRow);
  // A new User starts with Customers, Products and Sales switched on (Figure 8); Human Resources stays off until granted.
  if (created.role === 'user') await grantDefaultRights(actor.id, created.id);
  return { user: created, tempPassword: password };
}

export async function updateUser(actor: Actor, id: number, input: Record<string, unknown>) {
  const target = await getTarget(actor, id);
  if (!canManage({ id: actor.id, role: actor.role }, target)) {
    throw new ServiceError(403, 'FORBIDDEN', 'You do not have rights to change this account.');
  }

  const value = checked(input);
  const role = parseRole(input.role);
  if (role && role !== target.role && !assignableRoles({ id: actor.id, role: actor.role }).includes(role)) {
    throw new ServiceError(403, 'FORBIDDEN', 'Only a Superadmin can change roles.');
  }

  // Bug #269: the email check, the last-Superadmin check and the role lookup are independent database calls.
  // They used to run one after another before the save; now they run together. Results are still read in the
  // old order, so the same error wins as before.
  const [emailCheck, lastCheck, roleLookup] = await Promise.allSettled([
    emailTaken(value.email, id),
    role && role !== 'superadmin' ? assertNotLastSuperadmin(target) : Promise.resolve(), // demoting
    role && role !== target.role ? roleIdFor(role) : Promise.resolve(undefined),
  ]);
  if (emailCheck.status === 'rejected') throw emailCheck.reason;
  if (emailCheck.value) throw EMAIL_USED();
  if (lastCheck.status === 'rejected') throw lastCheck.reason;
  if (roleLookup.status === 'rejected') throw roleLookup.reason;

  const patch: Record<string, unknown> = {
    first_name: value.firstName,
    last_name: value.lastName,
    email: value.email,
  };
  if (roleLookup.value !== undefined) patch.role_id = roleLookup.value;

  const { data, error } = await supabaseAdmin.from('app_user').update(patch).eq('user_id', id).select(SELECT).single();
  if (error) {
    if (error.code === '23505') throw EMAIL_USED();
    throwIfLastSuperadmin(error);
    console.error('[users] update failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not save the user.');
  }
  return { user: toRow(data as unknown as DbRow) };
}

export async function setBlocked(actor: Actor, id: number, blocked: boolean) {
  const target = await getTarget(actor, id);
  if (!canManage({ id: actor.id, role: actor.role }, target)) {
    throw new ServiceError(403, 'FORBIDDEN', 'You do not have rights to change this account.');
  }
  if (blocked) await assertNotLastSuperadmin(target);
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .update({ is_blocked: blocked })
    .eq('user_id', id)
    .select(SELECT)
    .single();
  if (error) {
    throwIfLastSuperadmin(error);
    console.error('[users] block failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not change the status.');
  }
  return { user: toRow(data as unknown as DbRow) };
}

/** S1-DEV-06: a Superadmin approves a pending account so it can sign in. */
export async function approveUser(actor: Actor, id: number) {
  if (actor.role !== 'superadmin') {
    throw new ServiceError(403, 'FORBIDDEN', 'Only a Superadmin can approve accounts.');
  }
  // Bug #270: the up-front lookup was a whole extra database round trip before every approval. The update below
  // already only touches a row that is still pending, so the lookup now runs only when nothing was updated,
  // to tell "no such user" (404) from "not pending" (409). The answers are the same as before.
  if (!Number.isInteger(id)) throw new ServiceError(404, 'NOT_FOUND', 'User not found.');
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .update({ account_status: 'active', is_blocked: false })
    .eq('user_id', id)
    .eq('account_status', 'pending')
    .select(SELECT)
    .maybeSingle();
  if (error) {
    console.error('[users] approve failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not approve the account.');
  }
  if (!data) {
    await getTarget(actor, id); // throws 404 when the account does not exist
    throw new ServiceError(409, 'NOT_PENDING', 'This account is not waiting for approval.', 'Not pending');
  }
  const approved = toRow(data as unknown as DbRow);
  // Same starting point as an account an Admin creates: Customers, Products and Sales on, Human Resources off.
  if (approved.role === 'user') await grantDefaultRights(actor.id, approved.id);
  return { user: approved };
}

/** S1-DEV-06: a Superadmin changes a user's role (for example, makes them an Admin). */
export async function setRole(actor: Actor, id: number, rawRole: unknown) {
  if (actor.role !== 'superadmin') {
    throw new ServiceError(403, 'FORBIDDEN', 'Only a Superadmin can change roles.');
  }
  const role = parseRole(rawRole);
  if (!role) throw new ServiceError(400, 'INVALID', 'Choose a valid role.', 'Wrong Role', ['role']);
  // Bug #271: the account lookup and the role lookup do not depend on each other, so they run together.
  // The account result is still checked first, so a missing or forbidden account answers 404 / 403 as before.
  const [targetResult, roleLookup] = await Promise.allSettled([getTarget(actor, id), roleIdFor(role)]);
  if (targetResult.status === 'rejected') throw targetResult.reason;
  const target = targetResult.value;
  if (!canManage({ id: actor.id, role: actor.role }, target)) {
    throw new ServiceError(403, 'FORBIDDEN', 'You do not have rights to change this account.');
  }
  if (role !== 'superadmin') await assertNotLastSuperadmin(target);
  if (roleLookup.status === 'rejected') throw roleLookup.reason;
  const { data, error } = await supabaseAdmin
    .from('app_user')
    .update({ role_id: roleLookup.value })
    .eq('user_id', id)
    .select(SELECT)
    .single();
  if (error) {
    throwIfLastSuperadmin(error);
    console.error('[users] set role failed:', error.message, error.code);
    throw new ServiceError(500, 'SERVER_ERROR', 'Could not change the role.');
  }
  return { user: toRow(data as unknown as DbRow) };
}

/** One account as a table row (used after a change request is approved). No visibility check: callers are Superadmin-only. */
export async function getUserRow(id: number) {
  const { data, error } = await supabaseAdmin.from('app_user').select(SELECT).eq('user_id', id).maybeSingle();
  if (error || !data) {
    console.error('[users] row lookup failed:', error?.message, error?.code);
    throw new ServiceError(404, 'NOT_FOUND', 'User not found.');
  }
  return toRow(data as unknown as DbRow);
}