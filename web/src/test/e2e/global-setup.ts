import type { FullConfig } from '@playwright/test';

import users from '../test-users.json';

// Bugs #268 / #269: in `next dev`, the first request to a page or API route is slow because Next.js compiles it
// on demand. That time used to be spent inside the first test that touched the route and pushed it past its
// timeout, even though the app worked once it finished. This runs once before the tests and visits the routes
// the User Management cases use, so they are already compiled when the tests start.
//
// It only warms things up. Any failure here is logged and ignored: the tests themselves decide pass or fail.

async function visit(label: string, url: string, init?: RequestInit) {
  const started = Date.now();
  try {
    const res = await fetch(url, { redirect: 'manual', ...init });
    console.log(`[warm-up] ${label}: ${res.status} in ${Date.now() - started} ms`);
    return res;
  } catch (e) {
    console.log(`[warm-up] ${label}: skipped (${(e as Error).message})`);
    return null;
  }
}

export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL ?? process.env.BASE_URL ?? 'http://localhost:3000';
  const json = { 'Content-Type': 'application/json' };

  await visit('login page', `${baseURL}/login`);

  // Real sign-in with the seeded Superadmin: compiles the login API and gives us a session cookie.
  const account = users.superadmin;
  const login = await visit('POST /api/auth/login', `${baseURL}/api/auth/login`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ email: account.email, password: account.password }),
  });
  const cookie = login?.headers.getSetCookie?.().map((c) => c.split(';')[0]).join('; ');
  if (!cookie) return; // seed accounts missing (run `npm run seed:user`) - nothing more to warm up

  const auth = { Cookie: cookie };
  await visit('dashboard', `${baseURL}/dashboard`, { headers: auth });
  await visit('users page', `${baseURL}/users`, { headers: auth });

  // user id 0 does not exist: these answer 404 / 400 and change nothing. They only compile the routes.
  await visit('PATCH /api/users/0', `${baseURL}/api/users/0`, {
    method: 'PATCH',
    headers: { ...json, ...auth },
    body: JSON.stringify({ approve: true }),
  });
  await visit('POST /api/users', `${baseURL}/api/users`, {
    method: 'POST',
    headers: { ...json, ...auth },
    body: JSON.stringify({}),
  });
}