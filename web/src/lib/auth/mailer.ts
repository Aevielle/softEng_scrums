import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { configuredAppUrl } from '@/lib/auth/origin';

let transporter: Transporter | null = null;

// Values pasted into the Vercel dashboard often carry quotes, spaces or a trailing newline.
const clean = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '').trim();

// Gmail only: an app password, or OAuth2 when the three GMAIL_* OAuth values are set
function settings() {
  const user = clean(process.env.GMAIL_USER);
  if (!user) throw new MailConfigError('GMAIL_USER is not set. Add it in Vercel > Project > Settings > Environment Variables, then redeploy.');

  const clientId = clean(process.env.GMAIL_CLIENT_ID);
  const clientSecret = clean(process.env.GMAIL_CLIENT_SECRET);
  const refreshToken = clean(process.env.GMAIL_REFRESH_TOKEN);
  // Google shows app passwords as "abcd efgh ijkl mnop"; the spaces are not part of it
  const appPassword = clean(process.env.GMAIL_APP_PASSWORD).replace(/\s+/g, '');

  if (clientId && clientSecret && refreshToken) {
    return { user, auth: { type: 'OAuth2' as const, user, clientId, clientSecret, refreshToken } };
  }
  if (appPassword) {
    return { user, auth: { user, pass: appPassword } };
  }

  throw new MailConfigError(
    'GMAIL_APP_PASSWORD is not set (or GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN). Add it in the Vercel environment variables, then redeploy.'
  );
}

/** A setup problem (missing variable), as opposed to Gmail refusing or being unreachable. */
export class MailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MailConfigError';
  }
}

/** Turns nodemailer's codes into something a person can act on. Safe to log, never sent to the browser. */
export function explainMailError(e: unknown): string {
  if (e instanceof MailConfigError) return e.message;
  const err = e as { code?: string; responseCode?: number; response?: string; message?: string };
  const raw = `${err?.code ?? ''} ${err?.responseCode ?? ''} ${err?.message ?? ''}`;

  if (err?.code === 'EAUTH' || err?.responseCode === 535 || /535|Username and Password not accepted|Invalid login/i.test(raw)) {
    return 'Gmail refused the login (EAUTH). GMAIL_APP_PASSWORD must be a 16-character App Password from an account with 2-Step Verification, and GMAIL_USER must be that same account.';
  }
  if (/534|5\.7\.9|Application-specific password required/i.test(raw)) {
    return 'Gmail wants an App Password, not the normal account password (turn on 2-Step Verification, then create one).';
  }
  if (err?.code === 'ETIMEDOUT' || err?.code === 'ESOCKET' || err?.code === 'ECONNECTION' || err?.code === 'ECONNREFUSED' || err?.code === 'ENOTFOUND' || err?.code === 'ENETUNREACH') {
    return `Could not reach smtp.gmail.com (${err.code}). The host may block outgoing SMTP.`;
  }
  if (err?.code === 'EENVELOPE') return `Gmail did not accept the recipient address (${err.message}).`;
  return err?.message || String(e);
}

function getTransporter() {
  const s = settings();
  // Timeouts so a blocked network can never hang a request; the transporter is rebuilt after a failure.
  // Explicit host/port (465 + TLS) instead of service: 'gmail', so nothing depends on nodemailer's service table.
  transporter ??= nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: s.auth,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

/** For the Superadmin "mail check": which settings exist (never their values) and whether Gmail accepts the login. */
export async function checkMailer() {
  const has = (k: string) => clean(process.env[k]).length > 0;
  const env = {
    GMAIL_USER: has('GMAIL_USER'),
    GMAIL_APP_PASSWORD: has('GMAIL_APP_PASSWORD'),
    GMAIL_OAUTH: has('GMAIL_CLIENT_ID') && has('GMAIL_CLIENT_SECRET') && has('GMAIL_REFRESH_TOKEN'),
    APP_URL: configuredAppUrl() || '(not set: the request host is used)',
    SESSION_SECRET: has('SESSION_SECRET'),
    NODE_ENV: process.env.NODE_ENV,
  };
  try {
    await getTransporter().verify();
    return { ok: true as const, env };
  } catch (e) {
    transporter = null;
    return { ok: false as const, env, problem: explainMailError(e) };
  }
}

const esc = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const appUrl = () => configuredAppUrl();

function layout(title: string, bodyHtml: string, button?: { label: string; href: string }) {
  const btn = button
    ? `<p><a href="${button.href}" style="display:inline-block;padding:12px 20px;background:#2858d1;color:#fff;` +
      `border-radius:8px;text-decoration:none;font-weight:bold">${esc(button.label)}</a></p>` +
      `<p style="color:#666;font-size:12px">If the button doesn't work, paste this into your browser:<br>${button.href}</p>`
    : '';
  return `<div style="font-family:Arial,sans-serif;max-width:480px"><h2>${esc(title)}</h2>${bodyHtml}${btn}</div>`;
}

async function deliver(to: string, subject: string, text: string, html: string) {
  const t = getTransporter();
  const { user } = settings();

  let info;
  try {
    info = await t.sendMail({ from: `"Hope, Inc. ERP" <${user}>`, to, subject, text, html });
  } catch (e) {
    transporter = null; // a bad connection or expired token must not stick around
    console.error('[mail] send failed:', explainMailError(e));
    throw e;
  }

  if (!info.accepted?.length) {
    throw new Error(`Mail server rejected the recipient: ${JSON.stringify(info.rejected)}`);
  }
  console.log('[mail] sent to', info.accepted.join(', '), 'id:', info.messageId);
}

export async function sendResetEmail(to: string, name: string, link: string, minutes: number) {
  await deliver(
    to,
    'Reset your Hope, Inc. ERP password',
    `Hi ${name},\n\nUse this link to set a new password. It expires in ${minutes} minutes and works once:\n${link}\n\n` +
      `If you didn't ask for this, you can ignore this email.`,
    layout(
      'Reset your password',
      `<p>Hi ${esc(name)},</p><p>Use the button below to set a new password. The link expires in ` +
        `<b>${minutes} minutes</b> and works once.</p>` +
        `<p style="color:#666;font-size:12px">If you didn't ask for this, you can ignore this email.</p>`,
      { label: 'Set a new password', href: link }
    )
  );
}

export async function sendRegistrationEmail(to: string, name: string, needsApproval: boolean) {
  const next = needsApproval
    ? 'Your account is now waiting for approval by an Admin. You can sign in once it is approved.'
    : 'Your account is ready. You can sign in now.';

  await deliver(
    to,
    'We received your Hope, Inc. ERP registration',
    `Hi ${name},\n\nThanks for registering for Hope, Inc. ERP.\n\n` +
      `Email: ${to}\nRole: User\n\n${next}\n\nIf you didn't register, you can ignore this email.`,
    layout(
      'Thanks for registering',
      `<p>Hi ${esc(name)},</p><p>We received your registration for Hope, Inc. ERP.</p>` +
        `<table style="border-collapse:collapse;margin:12px 0">` +
        `<tr><td style="padding:4px 16px 4px 0;color:#666">Email</td><td><b>${esc(to)}</b></td></tr>` +
        `<tr><td style="padding:4px 16px 4px 0;color:#666">Role</td><td><b>User</b></td></tr>` +
        `<tr><td style="padding:4px 16px 4px 0;color:#666">Status</td>` +
        `<td><b>${needsApproval ? 'Waiting for approval' : 'Active'}</b></td></tr></table>` +
        `<p>${esc(next)}</p>` +
        `<p style="color:#666;font-size:12px">If you didn't register, you can ignore this email.</p>`
    )
  );
}

export async function sendApprovedEmail(to: string, name: string) {
  const url = appUrl();

  await deliver(
    to,
    'Your Hope, Inc. ERP account is approved',
    `Hi ${name},\n\nYour account has been approved. You can now sign in${url ? `:\n${url}` : '.'}`,
    layout(
      'Your account is approved',
      `<p>Hi ${esc(name)},</p><p>Your account has been approved. You can now sign in.</p>`,
      url ? { label: 'Go to Hope, Inc. ERP', href: url } : undefined
    )
  );
}

export async function sendLoginCodeEmail(to: string, name: string, code: string, minutes: number) {
  await deliver(
    to,
    `${code} is your Hope, Inc. ERP verification code`,
    `Hi ${name},\n\nYour verification code is ${code}. It expires in ${minutes} minutes and works once.\n\n` +
      `If you didn't try to sign in, someone may know your password: please change it.`,
    layout(
      'Your verification code',
      `<p>Hi ${esc(name)},</p><p>Enter this code to finish signing in to Hope, Inc. ERP:</p>` +
        `<p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:16px 0">${esc(code)}</p>` +
        `<p>It expires in <b>${minutes} minutes</b> and works once.</p>` +
        `<p style="color:#666;font-size:12px">If you didn't try to sign in, someone may know your password: please change it.</p>`
    )
  );
}
