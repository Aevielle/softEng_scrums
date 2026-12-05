import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { listAudit } from '@/lib/audit/service';

// GET /api/audit-log?user=5&module=sales&action=EDIT&from=2026-10-01&to=2026-10-31&q=T-002&page=2   (S4-DEV-08)
// SUPERADMIN ONLY. Not signed in -> 401. An Admin or a User -> 403, because the "audit" module is not in their access
// list (see accessFor in lib/auth/permissions.ts); listAudit() checks the role again before it reads anything.
// Read-only: no body, nothing is ever changed through this route.
export async function GET(req: Request) {
  const auth = await authorizeApi('audit');
  if (!auth.ok) return auth.response;

  try {
    const q = new URL(req.url).searchParams;
    const page = await listAudit(auth.user, {
      user: q.get('user'),
      module: q.get('module'),
      action: q.get('action'),
      from: q.get('from'),
      to: q.get('to'),
      q: q.get('q'),
      page: q.get('page'),
    });
    return NextResponse.json({ audit: page }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return fail(e);
  }
}
