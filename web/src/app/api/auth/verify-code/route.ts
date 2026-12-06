import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { createSession } from '@/lib/auth/session';
import {
  CODE_LENGTH,
  checkLoginCode,
  clearChallenge,
  codeSecondsLeft,
  readChallenge,
  resendWaitSeconds,
} from '@/lib/auth/login-code';

const fail = (code: string, title: string, message: string, status: number, extra: object = {}) =>
  NextResponse.json({ code, title, message, ...extra }, { status });

// What the code screen needs when the page was reloaded or the user came back from Google / GitHub
export async function GET() {
  const ch = await readChallenge();
  if (!ch) return fail('NO_CHALLENGE', 'Sign in again', 'Your sign-in session expired. Please sign in again.', 401);
  return NextResponse.json({
    user: { firstName: ch.name, email: ch.email, role: ch.role },
    redirect: ch.mustChange ? '/set-password' : '/dashboard',
    expiresIn: codeSecondsLeft(ch),
    resendIn: resendWaitSeconds(ch),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const entered = String(body.code ?? '').replace(/\D/g, '');

    if (entered.length !== CODE_LENGTH) {
      return fail('EMPTY', 'Enter the code', `Please enter the ${CODE_LENGTH}-digit verification code.`, 400);
    }

    const result = await checkLoginCode(entered);

    if (!result.ok) {
      if (result.reason === 'NO_CHALLENGE') {
        return fail('NO_CHALLENGE', 'Sign in again', 'Your sign-in session expired. Please sign in again.', 401);
      }
      if (result.reason === 'EXPIRED') {
        return fail('EXPIRED', 'Code Expired', 'This code has expired. Press Resend to get a new one.', 410);
      }
      if (result.reason === 'LOCKED') {
        await clearChallenge();
        return fail('LOCKED', 'Too many tries', 'Too many wrong codes. Please sign in again to get a new code.', 429);
      }
      return fail(
        'WRONG',
        'Wrong Code',
        result.triesLeft && result.triesLeft > 0
          ? `That code is incorrect. ${result.triesLeft} ${result.triesLeft === 1 ? 'try' : 'tries'} left.`
          : 'That code is incorrect. Please try again.',
        401
      );
    }

    const ch = result.challenge;
    let role = ch.role;
    let mustChange = ch.mustChange;
    let sub = `demo-${ch.role.toLowerCase()}`;

    if (ch.uid !== null) {
      // Look the account up again: it may have been blocked or changed while the code was out
      const { data: user, error } = await supabaseAdmin
        .from('app_user')
        .select('user_id, is_blocked, account_status, must_change_password, role:role_id(role_name)')
        .eq('user_id', ch.uid)
        .maybeSingle();

      if (error) {
        console.error('[verify-code] app_user query failed:', error.message, error.code);
        return fail('SERVER', 'Server Error', 'Something went wrong on our side. Please try again.', 500);
      }
      if (!user || user.is_blocked || user.account_status !== 'active') {
        await clearChallenge();
        return fail('BLOCKED', 'Account not available', 'Your account is not active. Please contact your administrator.', 403);
      }
      const roleObj = Array.isArray(user.role) ? user.role[0] : user.role;
      role = roleObj?.role_name ?? ch.role;
      mustChange = !!user.must_change_password;
      sub = String(user.user_id);
    }

    await createSession({ sub, role, mustChange }, ch.remember);
    await clearChallenge();

    return NextResponse.json({
      redirect: mustChange ? '/set-password' : '/dashboard',
      user: { firstName: ch.name, email: ch.email, role },
    });
  } catch (err) {
    console.error('[verify-code] unexpected error:', err);
    return fail('SERVER', 'Server Error', 'Something went wrong on our side. Please try again.', 500);
  }
}
