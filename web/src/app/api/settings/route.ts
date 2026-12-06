import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { getSettings, saveSettings } from '@/lib/settings/service';

// Superadmin only. Sign in and Register read the settings on the server, so nothing public is exposed here.
const forbidden = () =>
  NextResponse.json({ code: 'FORBIDDEN', title: 'Not allowed', message: 'Only a Superadmin can open System Settings.' }, { status: 403 });

export async function GET() {
  const auth = await authorizeApi('settings');
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'superadmin') return forbidden();
  return NextResponse.json({ settings: await getSettings() });
}

export async function PUT(req: Request) {
  const auth = await authorizeApi('settings');
  if (!auth.ok) return auth.response;
  if (auth.user.role !== 'superadmin') return forbidden();

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ code: 'INVALID', title: 'Check the form', message: 'Send the settings as JSON.' }, { status: 400 });
  }
  try {
    return NextResponse.json({ settings: await saveSettings(auth.user, body) });
  } catch {
    return NextResponse.json(
      { code: 'SERVER_ERROR', title: 'Could not save settings', message: 'Something went wrong on our side. Please try again.' },
      { status: 500 }
    );
  }
}
