import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { sendLoginCodeEmail, explainMailError } from '@/lib/auth/mailer';

// Email code for Admin / Superadmin sign in (System Settings > "Require email code for Admin sign in").
//
// No new table: a code is one row in the existing password_reset_tokens table, told apart from reset links by
// its token_hash prefix ("otp:" = a code, "otpfail:" = one wrong guess). Reset links never start with those.
// Only an HMAC of the code is stored, never the code. The session cookie is NOT created until the code is right;
// until then the browser only holds a short-lived signed "challenge" cookie.

export const CODE_LENGTH = 6;
export const CODE_TTL_SEC = 180; // 03:00, same as the screen
export const RESEND_COOLDOWN_SEC = 30;
export const MAX_WRONG_TRIES = 5;
const MAX_CODES_PER_15_MIN = 6;
const CHALLENGE_COOKIE = 'login_challenge';
const CHALLENGE_TTL_SEC = 10 * 60;

export type Challenge = {
  cid: string; // id of the code row (real accounts) or a random id (demo accounts)
  uid: number | null; // null = demo account (no row in app_user)
  email: string;
  name: string;
  role: string;
  mustChange: boolean;
  remember: boolean;
  codeExp: number; // epoch seconds
  sentAt: number; // epoch seconds, for the Resend cooldown of demo accounts
  h?: string; // demo accounts only: HMAC of the code
};

export class CodeMailError extends Error {}
export class CodeLimitError extends Error {
  constructor(public retryIn: number, message: string) {
    super(message);
  }
}

const secretKey = () => {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error('SESSION_SECRET is not set');
  return s;
};
const jwtKey = () => new TextEncoder().encode(secretKey());

const hmac = (uid: number | null, cid: string, code: string) =>
  createHmac('sha256', secretKey()).update(`${uid ?? 'demo'}:${cid}:${code}`).digest('hex');

const sameHex = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

const newCode = () => String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, '0');
const nowSec = () => Math.floor(Date.now() / 1000);

/* ---------------- challenge cookie ---------------- */

async function writeChallenge(c: Challenge) {
  const { exp: _e, iat: _i, ...claims } = c as Challenge & { exp?: number; iat?: number };
  const token = await new SignJWT({ ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${CHALLENGE_TTL_SEC}s`)
    .sign(jwtKey());
  (await cookies()).set(CHALLENGE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: CHALLENGE_TTL_SEC,
  });
}

export async function readChallenge(): Promise<Challenge | null> {
  const token = (await cookies()).get(CHALLENGE_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, jwtKey());
    return payload as unknown as Challenge;
  } catch {
    return null;
  }
}

export async function clearChallenge() {
  (await cookies()).set(CHALLENGE_COOKIE, '', { path: '/api/auth', maxAge: 0 });
}

/* ---------------- issuing a code ---------------- */

type Who = Pick<Challenge, 'uid' | 'email' | 'name' | 'role' | 'mustChange' | 'remember'>;

/**
 * Creates a new code, emails it and sets the challenge cookie.
 * Real accounts: throws CodeLimitError when too many codes were asked for, CodeMailError when the mail fails.
 * Demo accounts get no email: the code is returned so the screen can show it (DEMO_LOGIN only).
 */
export async function issueLoginCode(who: Who): Promise<{ expiresIn: number; resendIn: number; demoCode?: string }> {
  const code = newCode();
  const cid = randomUUID();
  const base = { ...who, cid, codeExp: nowSec() + CODE_TTL_SEC, sentAt: nowSec() };

  if (who.uid === null) {
    await writeChallenge({ ...base, h: hmac(null, cid, code) });
    return { expiresIn: CODE_TTL_SEC, resendIn: RESEND_COOLDOWN_SEC, demoCode: code };
  }

  // Too many codes in a short time: stop mail-bombing a mailbox
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { count, error: countError } = await supabaseAdmin
    .from('password_reset_tokens')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', who.uid)
    .like('token_hash', 'otp:%')
    .gt('created_at', since);
  if (countError) throw new Error(`code count failed: ${countError.message}`);
  if ((count ?? 0) >= MAX_CODES_PER_15_MIN) {
    throw new CodeLimitError(60, 'Too many codes were requested. Please wait a few minutes and sign in again.');
  }

  // Older unused codes stop working (only codes: reset links are left alone)
  const { error: cancelError } = await supabaseAdmin
    .from('password_reset_tokens')
    .update({ is_used: true })
    .eq('user_id', who.uid)
    .eq('is_used', false)
    .like('token_hash', 'otp:%');
  if (cancelError) throw new Error(`code cancel failed: ${cancelError.message}`);

  const { error: insertError } = await supabaseAdmin.from('password_reset_tokens').insert({
    id: cid,
    user_id: who.uid,
    token_hash: `otp:${hmac(who.uid, cid, code)}`,
    expires_at: new Date(Date.now() + CODE_TTL_SEC * 1000).toISOString(),
    is_used: false,
  });
  if (insertError) throw new Error(`code insert failed: ${insertError.message}`);

  try {
    // Waits for Gmail on purpose: a serverless host may freeze a background task before the mail leaves.
    await Promise.race([
      sendLoginCodeEmail(who.email, who.name || 'there', code, CODE_TTL_SEC / 60),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error('Mail server did not answer in 12 seconds')), 12_000)),
    ]);
  } catch (e) {
    console.error('[login-code] email failed:', explainMailError(e));
    await supabaseAdmin.from('password_reset_tokens').update({ is_used: true }).eq('id', cid);
    throw new CodeMailError(explainMailError(e));
  }

  await writeChallenge(base);
  return { expiresIn: CODE_TTL_SEC, resendIn: RESEND_COOLDOWN_SEC };
}

/* ---------------- checking a code ---------------- */

export type CheckResult =
  | { ok: true; challenge: Challenge }
  | { ok: false; reason: 'NO_CHALLENGE' | 'EXPIRED' | 'WRONG' | 'LOCKED'; triesLeft?: number };

export async function checkLoginCode(entered: string): Promise<CheckResult> {
  const ch = await readChallenge();
  if (!ch) return { ok: false, reason: 'NO_CHALLENGE' };
  if (ch.codeExp <= nowSec()) return { ok: false, reason: 'EXPIRED' };

  // Demo accounts: no database row, so no try counter (DEMO_LOGIN is for classroom demos only)
  if (ch.uid === null) {
    return ch.h && sameHex(hmac(null, ch.cid, entered), ch.h)
      ? { ok: true, challenge: ch }
      : { ok: false, reason: 'WRONG', triesLeft: MAX_WRONG_TRIES };
  }

  const { data: row, error } = await supabaseAdmin
    .from('password_reset_tokens')
    .select('id, token_hash, is_used, expires_at')
    .eq('id', ch.cid)
    .eq('user_id', ch.uid)
    .like('token_hash', 'otp:%')
    .maybeSingle();
  if (error) throw new Error(`code lookup failed: ${error.message}`);
  if (!row || row.is_used || new Date(row.expires_at).getTime() <= Date.now()) return { ok: false, reason: 'EXPIRED' };

  // Count the guess BEFORE checking it, so a burst of parallel guesses cannot all slip under the limit
  await supabaseAdmin.from('password_reset_tokens').insert({
    user_id: ch.uid,
    token_hash: `otpfail:${ch.cid}:${randomBytes(8).toString('hex')}`,
    expires_at: new Date(Date.now() + CHALLENGE_TTL_SEC * 1000).toISOString(),
    is_used: true,
  });
  const { count } = await supabaseAdmin
    .from('password_reset_tokens')
    .select('id', { count: 'exact', head: true })
    .like('token_hash', `otpfail:${ch.cid}:%`);
  const tries = count ?? MAX_WRONG_TRIES + 1;

  if (tries > MAX_WRONG_TRIES) {
    await supabaseAdmin.from('password_reset_tokens').update({ is_used: true }).eq('id', ch.cid);
    return { ok: false, reason: 'LOCKED' };
  }

  if (!sameHex(`otp:${hmac(ch.uid, ch.cid, entered)}`, row.token_hash)) {
    return { ok: false, reason: 'WRONG', triesLeft: MAX_WRONG_TRIES - tries };
  }

  // Right code: use it up (only one request can do this)
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from('password_reset_tokens')
    .update({ is_used: true })
    .eq('id', ch.cid)
    .eq('is_used', false)
    .gt('expires_at', new Date().toISOString())
    .select('id')
    .maybeSingle();
  if (claimError) throw new Error(`code claim failed: ${claimError.message}`);
  if (!claimed) return { ok: false, reason: 'EXPIRED' };

  await supabaseAdmin.from('password_reset_tokens').delete().like('token_hash', `otpfail:${ch.cid}:%`);
  return { ok: true, challenge: ch };
}

/** Seconds until Resend is allowed again for this challenge (0 = allowed now). */
export function resendWaitSeconds(ch: Challenge) {
  return Math.max(0, ch.sentAt + RESEND_COOLDOWN_SEC - nowSec());
}

export const codeSecondsLeft = (ch: Challenge) => Math.max(0, ch.codeExp - nowSec());
