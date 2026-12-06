import { NextResponse } from 'next/server';
import {
  CodeLimitError,
  CodeMailError,
  issueLoginCode,
  readChallenge,
  resendWaitSeconds,
} from '@/lib/auth/login-code';

export const maxDuration = 30;

const fail = (code: string, title: string, message: string, status: number, extra: object = {}) =>
  NextResponse.json({ code, title, message, ...extra }, { status });

export async function POST() {
  try {
    const ch = await readChallenge();
    if (!ch) return fail('NO_CHALLENGE', 'Sign in again', 'Your sign-in session expired. Please sign in again.', 401);

    const wait = resendWaitSeconds(ch);
    if (wait > 0) {
      return fail('TOO_SOON', 'Please wait', `You can ask for a new code in ${wait} seconds.`, 429, { resendIn: wait });
    }

    try {
      const sent = await issueLoginCode({
        uid: ch.uid,
        email: ch.email,
        name: ch.name,
        role: ch.role,
        mustChange: ch.mustChange,
        remember: ch.remember,
      });
      return NextResponse.json(sent);
    } catch (e) {
      if (e instanceof CodeLimitError) return fail('TOO_MANY', 'Too many codes', e.message, 429);
      if (e instanceof CodeMailError) {
        return fail('EMAIL', 'Email not sent', 'We could not send the verification code. Please try again in a moment.', 502);
      }
      throw e;
    }
  } catch (err) {
    console.error('[resend-code] unexpected error:', err);
    return fail('SERVER', 'Server Error', 'Something went wrong on our side. Please try again.', 500);
  }
}
