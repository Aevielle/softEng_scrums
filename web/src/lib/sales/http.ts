import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { rightsFor } from '@/lib/auth/rights';
import type { CurrentUser } from '@/lib/auth/permissions';

// Gate shared by POST /api/sales, PATCH /api/sales/[transno] (S4-DEV-01) and DELETE /api/sales/[transno] (S4-DEV-07).
// Hiding a button is only a courtesy; this is the check that actually refuses the request.
// Order, so a person without the right learns nothing else about the request:
//   1. signed in + "sales" module (401 / 403)   2. the specific right (403)
//   3. JSON content type (415)                  4. body parses (400)
// Delete has no body, so it passes { body: false } and stops after step 2.
// The service checks the right again (defence in depth), so a future caller of the service cannot skip it.

type WriteAuth =
  | { ok: true; user: CurrentUser; body: unknown }
  | { ok: false; response: NextResponse };

export async function authorizeSaleWrite(
  req: Request,
  rightName: string,
  opts: { body?: boolean } = {}
): Promise<WriteAuth> {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth;

  const rights = await rightsFor(auth.user);
  if (!rights.has(rightName)) {
    return {
      ok: false,
      response: NextResponse.json(
        { code: 'FORBIDDEN', title: 'Not allowed', message: `You need the "${rightName}" right to do this.` },
        { status: 403 }
      ),
    };
  }

  // Delete has no body: the right is already checked, and a cross-site <form> cannot send DELETE anyway.
  if (opts.body === false) return { ok: true, user: auth.user, body: null };

  // A plain cross-site <form> cannot send application/json, so this also blocks that kind of forged request.
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return {
      ok: false,
      response: NextResponse.json({ code: 'INVALID', message: 'Send the sale as JSON.' }, { status: 415 }),
    };
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return {
      ok: false,
      response: NextResponse.json({ code: 'INVALID', message: 'Send the sale as JSON.' }, { status: 400 }),
    };
  }
  return { ok: true, user: auth.user, body };
}