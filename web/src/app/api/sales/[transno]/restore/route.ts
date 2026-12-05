import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { restoreSale } from '@/lib/sales/service';

// POST /api/sales/T-001/restore
// Admin and Superadmin only (checked in the service). Brings the sale back Active; the Stamp becomes "EDITED <who> <when>".
// Must be sent as JSON: a plain cross-site <form> cannot send that content type, so it cannot forge a restore.
// 200 { sale } | 401 | 403 | 404 | 409 | 415
export async function POST(req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth.response;

  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ code: 'INVALID', message: 'Send the request as JSON.' }, { status: 415 });
  }

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await restoreSale(auth.user, transno));
  } catch (e) {
    return fail(e);
  }
}