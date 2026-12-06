// The Stamp column text, as in Figure 9: "CREATED system 2026-10-01 9:00 AM", "EDITED user1 2026-10-13 1:01 PM".
// One helper so Add, Edit and the later Delete / Restore tickets write the exact same shape.

export type StampAction = 'CREATED' | 'EDITED' | 'DELETED';

/** `email` is the signed-in user's email: the part before "@" is shown (user1@hope.com -> user1). */
export function makeStamp(action: StampAction, email: string, at: Date = new Date()): string {
  const who = email.split('@')[0].trim() || 'system';
  // Manila time on the server, so the stamp is the same whatever time zone the server runs in.
  const date = at.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }); // YYYY-MM-DD
  const time = at
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
    .replace(/[\u202f\u00a0]/g, ' ');
  return `${action} ${who} ${date} ${time}`;
}

// Stamps written by the database itself (imported or older rows) look like "ADD postgres 2026-11-21 05:40 PM" or
// "RESTORE authenticator 2026-12-06 04:54 PM". Those are database roles, not app users. This only changes how a stamp is
// SHOWN, to the shape in the Student Guide (Figure 9): "CREATED system 2026-11-21 5:40 PM". Nothing is changed in the database.
const DB_ROLES = new Set(['postgres', 'authenticator', 'service_role', 'supabase_admin', 'anon', 'authenticated', 'dashboard_user']);
const ACTION: Record<string, StampAction> = {
  ADD: 'CREATED', INSERT: 'CREATED', CREATE: 'CREATED', CREATED: 'CREATED',
  EDIT: 'EDITED', EDITED: 'EDITED', UPDATE: 'EDITED', UPDATED: 'EDITED', RESTORE: 'EDITED', RESTORED: 'EDITED',
  DELETE: 'DELETED', DELETED: 'DELETED',
};

export function formatStamp(raw: string | null | undefined): string {
  const text = (raw ?? '').trim();
  if (!text) return '—';
  const m = text.match(/^([A-Za-z]+)\s+(\S+)\s+(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
  if (!m) return text;
  const action = ACTION[m[1].toUpperCase()] ?? m[1].toUpperCase();
  const who = DB_ROLES.has(m[2].toLowerCase()) ? 'system' : m[2];
  return `${action} ${who} ${m[3]} ${Number(m[4])}:${m[5]} ${m[6].toUpperCase()}`;
}