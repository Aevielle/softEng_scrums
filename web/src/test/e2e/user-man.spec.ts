import path from 'node:path';
import { expect, test } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

import users from '../test-users.json';

const superAdmin = users.superadmin;
const testedDate = new Date().toISOString().slice(0, 10);

function supabaseAdmin() {
  dotenv.config({ path: '.env.test', quiet: true });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) throw new Error('Missing Supabase test environment variables.');
  return createClient(supabaseUrl, serviceRoleKey);
}

async function roleId(roleName: string) {
  const supabase = supabaseAdmin();
  const { data, error } = await supabase
    .from('role')
    .select('role_id')
    .eq('role_name', roleName)
    .single();
  if (error || !data) throw new Error(`Could not find role ${roleName}: ${error?.message}`);
  return data.role_id as number;
}

async function createTestUser(options: {
  email: string;
  role: string;
  accountStatus?: string;
  blocked?: boolean;
}) {
  const supabase = supabaseAdmin();
  const { data, error } = await supabase
    .from('app_user')
    .insert({
      first_name: 'Playwright',
      last_name: 'Test',
      email: options.email,
      password_hash: await bcrypt.hash('@ValidPass1', 12),
      role_id: await roleId(options.role),
      account_status: options.accountStatus ?? 'active',
      is_blocked: options.blocked ?? false,
      must_change_password: false,
    })
    .select('user_id')
    .single();
  if (error) throw new Error(`Could not create test user: ${error.message}`);
  return data.user_id as number;
}

async function deleteTestUsers(emails: string[]) {
  if (emails.length === 0) return;
  const { error } = await supabaseAdmin()
    .from('app_user')
    .delete()
    .in('email', emails);
  if (error) throw new Error(`Could not clean test users: ${error.message}`);
}

// React puts __reactProps$... on a DOM node once it has hydrated it. Typing before that can be wiped
// when hydration resets a controlled input, which made the sign-in click do nothing.
async function waitForHydration(page: import('@playwright/test').Page, selector: string) {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
    },
    selector
  );
}

async function login(page: import('@playwright/test').Page, account: { email: string; password: string }) {
  await page.goto('/login');
  await page.waitForLoadState('networkidle');
  await waitForHydration(page, '#loginPassword');
  await page.getByLabel('Email').fill(account.email);
  await page.locator('#loginPassword').fill(account.password);
  await page.getByRole('dialog', { name: 'Sign in to Hope ERP' }).getByRole('button', { name: 'Sign in', exact: true }).click();
  const verification = page.getByRole('heading', { name: 'Verify your identity' });
  const signInSuccess = page.getByText('Sign in successful');
  const step = await Promise.race([
    verification.waitFor({ state: 'visible' }).then(() => 'verify'),
    signInSuccess.waitFor({ state: 'visible' }).then(() => 'success'),
  ]);

  if (step === 'verify') {
    const demoCode = await page.locator('p', { hasText: 'Demo code:' }).locator('strong').textContent();
    if (!demoCode || !/^\d{6}$/.test(demoCode)) throw new Error('Verification code was not found.');
    for (let i = 0; i < 6; i++) {
      await page.getByLabel(`Digit ${i + 1}`).fill(demoCode[i]);
    }
    await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  }
  await expect(signInSuccess).toBeVisible();
  await page.getByRole('button', { name: 'Proceed to Dashboard' }).click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
}

async function openUserManagement(page: import('@playwright/test').Page) {
  await page.getByRole('link', { name: 'User Management' }).click();
  // /users loads every account from the database before it renders, so give the page time to settle.
  await page.waitForURL(/\/users$/, { timeout: 60_000 });
  await expect(page.getByText('User Management', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Add User', exact: true })).toBeVisible();
}

// Clicks a button and waits for the PATCH /api/users/:id it sends. Both are set up together so the
// response can never be missed, and the real status is reported if the server answers with an error.
async function clickAndWaitForPatch(page: import('@playwright/test').Page, click: () => Promise<void>) {
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => /\/api\/users\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'PATCH',
      { timeout: 45_000 }
    ),
    click(),
  ]);
  expect(response.ok(), `PATCH ${response.url()} answered ${response.status()}: ${await response.text()}`).toBe(true);
  return response;
}

test.describe.configure({ mode: 'default', timeout: 90_000 });

test.afterEach(async ({ page }, testInfo) => {
  const testName = testInfo.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const screenshotPath = path.join(
    __dirname,
    'screenshots',
    `${testName}-${testInfo.status}-${testedDate}.png`
  );

  await page.screenshot({ path: screenshotPath, fullPage: true });
  // Short fixed name: Playwright adds a long hash and the test title to this path, which overflowed Windows' limit.
  await testInfo.attach('screenshot', {
    path: screenshotPath,
    contentType: 'image/png',
  });
});

test('Superadmin adds a user', async ({ page }) => {
  const testEmail = `playwright.add.${Date.now()}@hope.erp.com`;
  try {
    await login(page, superAdmin);
    await openUserManagement(page);

    await page.getByRole('button', { name: '+ Add User', exact: true }).click();
    await page.getByLabel('First name').fill('Test');
    await page.getByLabel('Last name').fill('User');
    await page.getByLabel('Email').fill(testEmail);
    await page.getByLabel('Role').selectOption('user');
    // Adding a user hashes a password and writes several rows, so wait for the real response first.
    const [addResponse] = await Promise.all([
      page.waitForResponse(
        (r) => new URL(r.url()).pathname === '/api/users' && r.request().method() === 'POST',
        { timeout: 45_000 }
      ),
      page.getByRole('button', { name: 'Save user', exact: true }).click(),
    ]);
    expect(addResponse.ok(), `POST /api/users answered ${addResponse.status()}: ${await addResponse.text()}`).toBe(true);

    await expect(page.getByText('User added', { exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: testEmail, exact: true })).toBeVisible();
    await expect(page.getByText(/temporary password/i)).toBeVisible();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

  } finally {
    await deleteTestUsers([testEmail]);
  }
});

test('Superadmin edits, blocks, and unblocks a User', async ({ page }) => {
  const testEmail = `playwright.manage.${Date.now()}@hope.erp.com`;
  try {
    await createTestUser({ email: testEmail, role: 'User' });
    await login(page, superAdmin);
    await openUserManagement(page);

    let row = page.getByRole('row').filter({ hasText: testEmail });
    await row.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByLabel('First name').fill('Edited');
    await page.getByLabel('Last name').fill('Account');
    await clickAndWaitForPatch(page, () => page.getByRole('button', { name: 'Save user', exact: true }).click());
    await expect(page.getByRole('dialog', { name: 'Edit user' })).not.toBeVisible();

    row = page.getByRole('row').filter({ hasText: testEmail });
    await expect(row.getByRole('cell', { name: 'Edited Account', exact: true })).toBeVisible();

    await clickAndWaitForPatch(page, () => row.getByRole('button', { name: 'Block', exact: true }).click());
    await expect(row.getByText('Blocked', { exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Unblock', exact: true })).toBeVisible();

    await clickAndWaitForPatch(page, () => row.getByRole('button', { name: 'Unblock', exact: true }).click());
    await expect(row.getByText('Active', { exact: true })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Block', exact: true })).toBeVisible();

  } finally {
    await deleteTestUsers([testEmail]);
  }
});

test('Superadmin approves a pending account', async ({ page }) => {
  const testEmail = `playwright.pending.${Date.now()}@hope.erp.com`;
  try {
    await createTestUser({ email: testEmail, role: 'User', accountStatus: 'pending' });
    await login(page, superAdmin);
    await openUserManagement(page);

    const pendingRow = page.getByRole('row').filter({ hasText: testEmail });
    await clickAndWaitForPatch(page, () => pendingRow.getByRole('button', { name: 'Approve', exact: true }).click());

    const userRow = page.getByRole('row').filter({ hasText: testEmail });
    await expect(userRow.getByText('Active', { exact: true })).toBeVisible();

  } finally {
    await deleteTestUsers([testEmail]);
  }
});

test('Superadmin makes a User an Admin', async ({ page }) => {
  const testEmail = `playwright.promote.${Date.now()}@hope.erp.com`;
  try {
    await createTestUser({ email: testEmail, role: 'User' });
    await login(page, superAdmin);
    await openUserManagement(page);

    const row = page.getByRole('row').filter({ hasText: testEmail });
    await clickAndWaitForPatch(page, () => row.getByRole('button', { name: 'Make Admin', exact: true }).click());
    await expect(row.getByText('ADMIN', { exact: true })).toBeVisible();

  } finally {
    await deleteTestUsers([testEmail]);
  }
});

test("Admin cannot see or edit a Superadmin", async ({ page }) => {
  const testEmail = `playwright.admin.${Date.now()}@hope.erp.com`;
  try {
    await createTestUser({ email: testEmail, role: 'Admin' });
    const adminAccount = { email: testEmail, password: '@ValidPass1' };
    await login(page, adminAccount);
    await openUserManagement(page);

    await expect(page.getByText(superAdmin.email, { exact: true })).not.toBeVisible();

    const { data: superadmin } = await supabaseAdmin()
      .from('app_user')
      .select('user_id')
      .ilike('email', superAdmin.email)
      .single();
    if (!superadmin) throw new Error('Seeded Superadmin account was not found.');

    const response = await page.request.patch(`/api/users/${superadmin.user_id}`, {
      data: { firstName: 'Unauthorized', lastName: 'Edit', email: superAdmin.email },
    });
    expect([403, 404]).toContain(response.status());

  } finally {
    await deleteTestUsers([testEmail]);
  }
});

test("last active Superadmin cannot be blocked or demoted", async ({ page }) => {
  const supabase = supabaseAdmin();
  const userRoleId = await roleId('User');
  const superRoleId = await roleId('Superadmin');
  const testEmail = `playwright.last-superadmin.${Date.now()}@hope.erp.com`;
  const targetId = await createTestUser({ email: testEmail, role: 'Superadmin' });
  let demotedIds: number[] = [];

  try {
    // Sign in first. The real Superadmins are only demoted for the few seconds the two requests below need
    // (bug #272: they used to stay demoted through the whole slow sign-in, which also left them demoted
    // in the failure screenshot).
    await login(page, { email: testEmail, password: '@ValidPass1' });
    await openUserManagement(page);

    const { data: superadmins, error } = await supabase.from('app_user').select('user_id').eq('role_id', superRoleId);
    if (error) throw new Error(`Could not load Superadmins: ${error.message}`);
    const otherIds = (superadmins ?? []).map((account) => account.user_id as number).filter((id) => id !== targetId);

    if (otherIds.length) {
      const { error: demoteError } = await supabase.from('app_user').update({ role_id: userRoleId }).in('user_id', otherIds);
      if (demoteError) throw new Error(`Could not set up the last-Superadmin case: ${demoteError.message}`);
      demotedIds = otherIds;
    }

    // The test account is now the only active Superadmin. Nobody can change their own row, so the API refuses
    // with 403; a 409 would come from the last-Superadmin guard itself. Either is the documented refusal.
    const blockResponse = await page.request.patch(`/api/users/${targetId}`, {
      data: { blocked: true },
      timeout: 60_000,
    });
    expect([403, 409], `Block answered ${blockResponse.status()}: ${await blockResponse.text()}`).toContain(blockResponse.status());

    const demoteResponse = await page.request.patch(`/api/users/${targetId}`, {
      data: { setRole: 'user' },
      timeout: 60_000,
    });
    expect([403, 409], `Demote answered ${demoteResponse.status()}: ${await demoteResponse.text()}`).toContain(demoteResponse.status());

    const { data: protectedAccount, error: protectionError } = await supabase
      .from('app_user')
      .select('role_id, is_blocked')
      .eq('user_id', targetId)
      .single();
    if (protectionError) throw new Error(`Could not verify protected account: ${protectionError.message}`);
    expect(protectedAccount.role_id).toBe(superRoleId);
    expect(protectedAccount.is_blocked).toBe(false);
  } finally {
    // Always put the real Superadmins back first, even if the case failed halfway.
    if (demotedIds.length) {
      const { error: restoreError } = await supabase.from('app_user').update({ role_id: superRoleId }).in('user_id', demotedIds);
      if (restoreError) {
        console.error(`RESTORE THE SUPERADMINS BY HAND: set role_id = ${superRoleId} for user_id ${demotedIds.join(', ')}. ${restoreError.message}`);
      }
    }
    await deleteTestUsers([testEmail]);
  }
});