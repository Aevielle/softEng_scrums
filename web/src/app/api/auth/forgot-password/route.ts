import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { newToken, hashToken, RESET_TTL_MIN } from '@/lib/auth/reset';
import { sendResetEmail } from '@/lib/auth/mailer';
import { siteOrigin } from '@/lib/auth/origin';
import { explainMailError } from '@/lib/auth/mailer';

// Gmail can take a few seconds; the default limit on some Vercel plans is 10 s, which killed the request mid-send.
export const maxDuration = 30;

const GENERIC = 'If that email is registered, we sent a secure reset link. Check your inbox.';

const sent = () => NextResponse.json({ message: GENERIC, expiresIn: RESET_TTL_MIN * 60 });

// `step` and the database message are only shown while developing; production only logs them.
const serverError = (step = 'unknown', detail = '') =>
  NextResponse.json(
    {
      code: 'SERVER',
      title: 'Server Error',
      message:
        process.env.NODE_ENV === 'development' && detail
          ? `Something went wrong (${step}): ${detail}`
          : 'Something went wrong on our side. Please try again.',
    },
    { status: 500 }
  );

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? '').trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { code: 'EMPTY', title: 'Empty Field', message: 'Please fill out the forms.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { code: 'FORMAT', title: 'Wrong Email', message: 'Enter valid email address.' }, { status: 400 });
    }

    // Case-insensitive; "_" and "%" are escaped so they can't act as wildcards
    const pattern = email.replace(/[\\%_]/g, '\\$&');

    const { data: user, error: lookupError } = await supabaseAdmin
      .from('app_user')
      .select('user_id, first_name, email, is_blocked, account_status')
      .ilike('email', pattern)
      .limit(1)
      .maybeSingle();

    // A failed lookup is a server problem, not "no such account"
    if (lookupError) {
      console.error('[forgot-password] user lookup failed:', lookupError.message, lookupError.code);
      return serverError('user lookup', lookupError.message);
    }

    // Unknown, blocked or not-yet-approved account: send nothing, answer the same way
    if (!user || user.is_blocked || user.account_status !== 'active') {
      console.log(
        '[forgot-password] no email sent for', email,
        user ? `(status: ${user.account_status}, blocked: ${user.is_blocked})` : '(no such account)'
      );
      return sent();
    }

    // A new request cancels any older unused links for this user
    const { error: cancelError } = await supabaseAdmin
      .from('password_reset_tokens')
      .update({ is_used: true })
      .eq('user_id', user.user_id)
      .eq('is_used', false)
      .not('token_hash', 'like', 'otp%'); // leave pending sign-in codes alone

    if (cancelError) {
      console.error('[forgot-password] could not cancel old links (table password_reset_tokens):', cancelError.message, cancelError.code);
      return serverError('old links', cancelError.message);
    }

    const token = newToken();
    const { error: insertError } = await supabaseAdmin.from('password_reset_tokens').insert({
      user_id: user.user_id,
      token_hash: hashToken(token),
      expires_at: new Date(Date.now() + RESET_TTL_MIN * 60_000).toISOString(),
      is_used: false,
    });

    if (insertError) {
      console.error('[forgot-password] token insert failed (table password_reset_tokens):', insertError.message, insertError.code);
      return serverError('new link', insertError.message);
    }

    const link = `${siteOrigin(req)}/reset-password?token=${token}`;
    const deliver = () => sendResetEmail(user.email, user.first_name || 'there', link, RESET_TTL_MIN);

    // Wait for the mail instead of using after(): serverless hosts can stop a background task before Gmail answers.
    try {
      await Promise.race([
        deliver(),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Mail server did not answer in 12 seconds')), 12_000)),
      ]);
    } catch (err) {
      // Used to be swallowed in production, so the screen said "sent" while nothing left the server.
      // The full reason goes to the log (Vercel > Logs); the screen gets a plain message.
      console.error('[forgot-password] email failed:', explainMailError(err));
      await supabaseAdmin.from('password_reset_tokens').update({ is_used: true }).eq('token_hash', hashToken(token));

      const reason = explainMailError(err);
      return NextResponse.json(
        {
          code: 'EMAIL',
          title: 'Email not sent',
          message:
            process.env.NODE_ENV === 'development'
              ? `Email failed: ${reason}`
              : 'We could not send the email right now. Please try again in a few minutes.',
        },
        { status: 502 }
      );
    }

    return sent();
  } catch (err) {
    console.error('[forgot-password] unexpected error:', err);
    return serverError('crash', err instanceof Error ? err.message : String(err));
  }
}