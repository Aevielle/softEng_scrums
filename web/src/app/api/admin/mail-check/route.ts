import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { checkMailer } from '@/lib/auth/mailer';

// Superadmin only. Open  /api/admin/mail-check  on the deployed site while signed in: it tells which mail settings
// the server can see (never their values) and whether Gmail accepts the login. Sends no email.
export async function GET(_req: Request) {
  const auth = await authorizeApi('settings');
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'superadmin') {
    return NextResponse.json({ code: 'FORBIDDEN', message: 'Only a Superadmin can run the mail check.' }, { status: 403 });
  }
  const result = await checkMailer();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}