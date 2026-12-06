import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createSession } from '@/lib/auth/session';
import { getSettings } from '@/lib/settings/service';
import { isAdmin } from '@/lib/auth/roles';
import { issueLoginCode, CodeMailError, CodeLimitError } from '@/lib/auth/login-code';

export const maxDuration = 30; // the code email is sent before answering

// Used so unknown emails take the same time as wrong passwords
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8.5G3b6dZlZk1X9F7sZ0vYQ3m8pYqe';

const fail = (code: string, message: string, status: number) =>
  NextResponse.json({ code, message }, { status });

// Demo accounts: any password works, but ONLY when DEMO_LOGIN=true
const DEMO_ACCOUNTS: Record<string, { firstName: string; role: string }> = {
  'superadmin@hope.com': { firstName: 'Superadmin', role: 'Superadmin' },
  'admin@hope.com': { firstName: 'Admin', role: 'Admin' },
  'user@hope.com': { firstName: 'User', role: 'User' },
};

export async function POST(req: Request) {
  try {
    let body: { email?: string; password?: string; remember?: boolean };
    try {
      body = await req.json();
    } catch {
      return fail('EMPTY', 'Please fill out the forms.', 400);
    }

    const { email, password, remember } = body;

    if (!email?.trim() || !password) {
      return fail('EMPTY', 'Please fill out the forms.', 400);
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return fail('WRONG_EMAIL', 'Enter valid email address.', 400);
    }

    const { data: user, error } = await supabaseAdmin
      .from('app_user')
      .select('user_id, first_name, email, password_hash, is_blocked, account_status, must_change_password, role:role_id(role_name)')
      .eq('email', cleanEmail)
      .maybeSingle();

    // A failed query is a server problem, not a bad login
    if (error) {
      console.error('[login] app_user query failed:', error.message, error.code);
      return fail('SERVER', 'Something went wrong on our side. Please try again.', 500);
    }

    // "Any password works" is only for the three demo accounts, and only when they are NOT real accounts.
    // If the database has a real user with that email, its own password is always checked.
    const demo = !user && process.env.DEMO_LOGIN === 'true' ? DEMO_ACCOUNTS[cleanEmail] : undefined;

    if (demo) {
      const { verify } = await getSettings();
      const info = { firstName: demo.firstName, email: cleanEmail, role: demo.role };

      // Demo Admin / Superadmin: same code step, but nothing to email (no real mailbox), so the screen shows the code.
      if (isAdmin(demo.role) && verify) {
        const sent = await issueLoginCode({
          uid: null, email: cleanEmail, name: demo.firstName, role: demo.role, mustChange: false, remember: !!remember,
        });
        return NextResponse.json({ verify: true, step: 'code', ...sent, user: info });
      }

      await createSession(
        { sub: `demo-${demo.role.toLowerCase()}`, role: demo.role, mustChange: false },
        !!remember
      );
      return NextResponse.json({ redirect: '/dashboard', verify: false, user: info });
    }

    // Created with Google / GitHub: no password exists yet, so nothing typed can ever match.
    if (user && !String(user.password_hash ?? '').startsWith('$2')) {
      return fail(
        'NO_PASSWORD',
        'This account signs in with Google or GitHub. Use Continue with Google / GitHub, or choose Forgot Password to set a password.',
        401
      );
    }

    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);

    // One general error for unknown email OR wrong password
    if (!user || !ok) {
      return fail('INVALID', 'Invalid email or password. Please check and try again.', 401);
    }

    // Checked only after the password is correct, so status isn't leaked to strangers
    // A declined sign-up request is Pending + Blocked when the database has no 'declined' status, so check it first.
    if (user.account_status === 'declined' || (user.account_status === 'pending' && user.is_blocked)) {
      return fail('DECLINED', 'Your account request was declined. Please contact your administrator.', 403);
    }

    if (user.is_blocked) {
      return fail('BLOCKED', 'Your account is blocked. Please contact your administrator.', 403);
    }

    if (user.account_status === 'pending') {
      return fail('PENDING', 'Your account is waiting for Superadmin approval.', 403);
    }

    // Any other status (for example a stray one) must not get a session either.
    if (user.account_status !== 'active') {
      return fail('INACTIVE', 'Your account is not active. Please contact your administrator.', 403);
    }

    const roleObj = Array.isArray(user.role) ? user.role[0] : user.role;
    const roleName = roleObj?.role_name ?? 'User';

    const { verify } = await getSettings();

    // Admin / Superadmin: the password alone is not enough. No session yet: a code goes to their email first,
    // and the session is only created by /api/auth/verify-code once that code is right.
    if (isAdmin(roleName) && verify) {
      try {
        const sent = await issueLoginCode({
          uid: user.user_id,
          email: user.email,
          name: user.first_name || 'there',
          role: roleName,
          mustChange: !!user.must_change_password,
          remember: !!remember,
        });
        return NextResponse.json({
          verify: true,
          step: 'code',
          ...sent,
          user: { firstName: user.first_name, email: user.email, role: roleName },
          redirect: user.must_change_password ? '/set-password' : '/dashboard',
        });
      } catch (e) {
        if (e instanceof CodeLimitError) return fail('TOO_MANY', e.message, 429);
        if (e instanceof CodeMailError) {
          // The password was right, so saying the mail failed reveals nothing to a stranger
          return fail('EMAIL', 'We could not send the verification code to your email. Please try again in a moment.', 502);
        }
        throw e;
      }
    }

    await createSession(
      { sub: String(user.user_id), role: roleName, mustChange: !!user.must_change_password },
      !!remember
    );

    return NextResponse.json({
      redirect: user.must_change_password ? '/set-password' : '/dashboard',
      verify: false,
      user: { firstName: user.first_name, email: user.email, role: roleName },
    });
  } catch (err) {
    // Anything unexpected (createSession, env vars, bcrypt, etc.) lands here
    console.error('[login] unexpected error:', err);
    return fail('SERVER', 'Something went wrong on our side. Please try again.', 500);
  }
}