import { supabaseAdmin } from '@/lib/supabase/admin';

// System Settings (Superadmin only), as in the prototype: company name, registrations, Admin e-mail code,
// and the two demo switches. No new table: like change requests, a save is one row in the existing audit_log
// (table_name = 'system_setting'); the newest row is the current setting. A missing row means the defaults.
const TABLE = 'system_setting';

export type Settings = {
  company: string;
  reg: boolean; // Allow new registrations
  verify: boolean; // Require email code for Admin sign in
  fail: boolean; // Demo: make saves fail (shows error messages)
  empty: boolean; // Demo: show empty lists
};

export const DEFAULT_SETTINGS: Settings = { company: 'Hope, Inc.', reg: true, verify: true, fail: false, empty: false };

export function cleanSettings(raw: unknown): Settings {
  const v = (raw ?? {}) as Record<string, unknown>;
  const company = typeof v.company === 'string' ? v.company.trim().slice(0, 80) : '';
  const b = (x: unknown, d: boolean) => (typeof x === 'boolean' ? x : d);
  return {
    company: company || DEFAULT_SETTINGS.company,
    reg: b(v.reg, DEFAULT_SETTINGS.reg),
    verify: b(v.verify, DEFAULT_SETTINGS.verify),
    fail: b(v.fail, DEFAULT_SETTINGS.fail),
    empty: b(v.empty, DEFAULT_SETTINGS.empty),
  };
}

/** Current settings. If the lookup fails the defaults are returned, so sign in and registration keep working. */
export async function getSettings(): Promise<Settings> {
  try {
    const { data, error } = await supabaseAdmin
      .from('audit_log')
      .select('new_values')
      .eq('table_name', TABLE)
      .order('audit_id', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error('[settings] load failed:', error.message, error.code);
      return DEFAULT_SETTINGS;
    }
    return data ? cleanSettings(data.new_values) : DEFAULT_SETTINGS;
  } catch (e) {
    console.error('[settings] load crashed:', e);
    return DEFAULT_SETTINGS;
  }
}

/** Superadmin only (the route checks, and so does this). */
export async function saveSettings(actor: { id: number | null; role: string }, input: unknown): Promise<Settings> {
  if (actor.role !== 'superadmin') throw new Error('FORBIDDEN');
  const next = cleanSettings(input);
  const old = await getSettings();
  const { error } = await supabaseAdmin.from('audit_log').insert({
    table_name: TABLE,
    action: 'ADD',
    record_key: 'settings',
    old_values: old,
    new_values: next,
    action_by: 'app',
    user_id: actor.id, // null for the demo Superadmin, which has no account row
  });
  if (error) {
    console.error('[settings] save failed:', error.message, error.code);
    throw new Error('SAVE_FAILED');
  }
  return next;
}

/** True while "Demo: show empty lists" is on. */
export async function listsAreEmpty(): Promise<boolean> {
  return (await getSettings()).empty;
}
