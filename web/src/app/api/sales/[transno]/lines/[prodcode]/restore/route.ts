import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { restoreLine } from '@/lib/salesdetail/service';

// POST /api/sales/T-001/lines/P-001/restore
// Admin and Superadmin only (checked in the service). Must be sent as JSON: a plain cross-site <form> cannot send
// that content type, so it cannot forge a restore.
export async function POST(req: Request, ctx: { params: Promise<{ transno: string; prodcode: string }> }) {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth.response;

  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return NextResponse.json({ code: 'INVALID', message: 'Send the request as JSON.' }, { status: 415 });
  }

  const { transno, prodcode } = await ctx.params;
  try {
    return NextResponse.json(await restoreLine(auth.user, transno, prodcode));
  } catch (e) {
    return fail(e);
  }
}
