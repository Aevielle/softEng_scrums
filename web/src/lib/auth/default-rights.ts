import { supabaseAdmin } from '@/lib/supabase/admin';
import { saveRightsFromApp } from '@/lib/auth/save-rights';

// What a NEW User can do from day one (Student Guide Figure 8, and the User account in Rilaneh's mockup):
// Customers, Products and Sales are switched on, Human Resources is not (its Quick Action shows greyed out).
// A module is "on" when the User holds at least one right in it (see lib/auth/permissions.ts), so each module
// gets the rights the mockup gives a new User. Names must match rights_catalogue.right_name.
// An Admin / Superadmin can change any of this later in the Rights dialog, and a User with every box
// unticked really has no modules (nothing is re-granted: this runs only once, when the account is created or approved).
export const DEFAULT_USER_RIGHTS = [
  'Add Customer',
  'Edit Customer', // Customers
  'Add Product',
  'Edit Product', // Products
  'View Sale Details', // Sales
] as const;

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Gives a brand-new User the default rights above. Safe to call twice: it does nothing when the account already
 * has any rights row (granted or removed), so it can never undo what an Admin set. Never throws: an account without
 * defaults is still a valid account (an Admin can tick rights by hand), so a failure is only logged.
 * `actorId` is whoever created / approved the account; it goes into audit_log like any other rights change.
 */
export async function grantDefaultRights(actorId: number | null, targetId: number): Promise<void> {
  if (actorId === null) return; // demo sessions have no account to log the change against
  try {
    // Bug #270: these two lookups are independent, so they run together (one round trip instead of two).
    const [existing, catalogue] = await Promise.all([
      supabaseAdmin.from('user_permission').select('id', { count: 'exact', head: true }).eq('user_id', targetId),
      supabaseAdmin.from('rights_catalogue').select('right_id, right_name'),
    ]);
    if (existing.error) throw existing.error;
    if ((existing.count ?? 0) > 0) return;
    if (catalogue.error) throw catalogue.error;
    const byName = new Map((catalogue.data ?? []).map((r) => [norm(String(r.right_name)), Number(r.right_id)]));

    const ids: number[] = [];
    const missing: string[] = [];
    for (const name of DEFAULT_USER_RIGHTS) {
      const id = byName.get(norm(name));
      if (id === undefined) missing.push(name);
      else ids.push(id);
    }
    if (missing.length) {
      console.error('[default-rights] not found in rights_catalogue (check the spelling):', missing.join(', '));
    }
    if (ids.length) await saveRightsFromApp(actorId, targetId, ids);
  } catch (e) {
    const err = e as { message?: string; code?: string };
    console.error('[default-rights] could not grant the default rights:', err.message, err.code);
  }
}