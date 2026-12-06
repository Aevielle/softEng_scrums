# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: user-man.spec.ts >> Admin cannot see or edit a Superadmin
- Location: src\test\e2e\user-man.spec.ts:242:1

# Error details

```
Error: Could not clean test users: TypeError: fetch failed
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e6] [cursor=pointer]:
    - button "Open Next.js Dev Tools" [ref=e7]
    - generic [ref=e11]:
      - button "Open issues overlay" [ref=e12]:
        - generic [ref=e13]:
          - generic [aria-hidden] [ref=e14]: "0"
          - generic [ref=e15]: "1"
        - generic [ref=e16]: Issue
      - button "Collapse issues badge" [ref=e17]
  - alert [ref=e20]
  - generic [ref=e21]:
    - banner [ref=e22]:
      - link "Hope, Inc." [ref=e23] [cursor=pointer]:
        - /url: /
        - generic [aria-hidden] [ref=e24]: H
      - navigation "Account" [ref=e26]:
        - button "Sign in" [ref=e27] [cursor=pointer]
        - button "Register" [ref=e28] [cursor=pointer]
        - button "Switch to light mode" [ref=e29] [cursor=pointer]:
          - generic [aria-hidden] [ref=e30]: ☀
          - generic [ref=e31]: Light
    - main [ref=e32]:
      - generic [ref=e33]:
        - heading "Run your business with clarity." [level=1] [ref=e34]
        - paragraph [ref=e35]: Hope, Inc. ERP brings customers, products, employees, sales, and role-based access together in one dependable business system.
        - generic [ref=e36]:
          - button "Sign in to Hope ERP →" [ref=e37] [cursor=pointer]
          - link "Explore the modules" [ref=e38] [cursor=pointer]:
            - /url: "#modules"
        - button "Dashboard preview Sign in to open Customers Accounts and terms Products Catalog and prices Sales Orders and revenue" [ref=e41] [cursor=pointer]:
          - generic [ref=e42]:
            - strong [ref=e43]: Dashboard preview
            - button "Sign in to open" [ref=e44]
          - generic [ref=e45]:
            - generic [ref=e46]:
              - strong [ref=e47]: Customers
              - generic [ref=e48]: Accounts and terms
            - generic [ref=e49]:
              - strong [ref=e50]: Products
              - generic [ref=e51]: Catalog and prices
            - generic [ref=e52]:
              - strong [ref=e53]: Sales
              - generic [ref=e54]: Orders and revenue
      - generic [ref=e64]:
        - paragraph [ref=e65]: One platform. Every workflow.
        - heading "Everything your team needs to work from one source." [level=2] [ref=e66]
        - paragraph [ref=e67]: Replace disconnected spreadsheets with an ERP that keeps every record linked, every role clear, and every report ready.
        - generic [ref=e68]:
          - button "01 Customer Management Keep customer records, payment terms, accounts, and interaction history in one reliable place. Learn more" [ref=e69] [cursor=pointer]:
            - generic [ref=e70]: "01"
            - heading "Customer Management" [level=3] [ref=e75]
            - paragraph [ref=e76]: Keep customer records, payment terms, accounts, and interaction history in one reliable place.
            - button "Learn more" [ref=e77]:
              - text: Learn more
              - generic [aria-hidden] [ref=e78]: →
          - button "02 Products & Sales Connect product pricing and inventory to sales, line items, invoices, and revenue reporting. Learn more" [ref=e79] [cursor=pointer]:
            - generic [ref=e80]: "02"
            - heading "Products & Sales" [level=3] [ref=e84]
            - paragraph [ref=e85]: Connect product pricing and inventory to sales, line items, invoices, and revenue reporting.
            - button "Learn more" [ref=e86]:
              - text: Learn more
              - generic [aria-hidden] [ref=e87]: →
          - button "03 People & Access Manage employees, job histories, departments, roles, and module-level user rights. Learn more" [ref=e88] [cursor=pointer]:
            - generic [ref=e89]: "03"
            - heading "People & Access" [level=3] [ref=e95]
            - paragraph [ref=e96]: Manage employees, job histories, departments, roles, and module-level user rights.
            - button "Learn more" [ref=e97]:
              - text: Learn more
              - generic [aria-hidden] [ref=e98]: →
    - contentinfo [ref=e99]:
      - generic [ref=e100]:
        - generic [aria-hidden] [ref=e101]: H
        - text: Hope, Inc.
      - generic [ref=e102]:
        - generic [ref=e103]: © 2026 Hope, Inc. ERP
        - button "Privacy" [ref=e104] [cursor=pointer]
        - button "Support" [ref=e105] [cursor=pointer]
```

# Test source

```ts
  1   | import path from 'node:path';
  2   | import { expect, test } from '@playwright/test';
  3   | import { createClient } from '@supabase/supabase-js';
  4   | import dotenv from 'dotenv';
  5   | import bcrypt from 'bcryptjs';
  6   | 
  7   | import users from '../test-users.json';
  8   | 
  9   | const superAdmin = users.superadmin;
  10  | const testedDate = new Date().toISOString().slice(0, 10);
  11  | 
  12  | function supabaseAdmin() {
  13  |   dotenv.config({ path: '.env.test', quiet: true });
  14  |   const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  15  |   const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  16  |   if (!supabaseUrl || !serviceRoleKey) throw new Error('Missing Supabase test environment variables.');
  17  |   return createClient(supabaseUrl, serviceRoleKey);
  18  | }
  19  | 
  20  | async function roleId(roleName: string) {
  21  |   const supabase = supabaseAdmin();
  22  |   const { data, error } = await supabase
  23  |     .from('role')
  24  |     .select('role_id')
  25  |     .eq('role_name', roleName)
  26  |     .single();
  27  |   if (error || !data) throw new Error(`Could not find role ${roleName}: ${error?.message}`);
  28  |   return data.role_id as number;
  29  | }
  30  | 
  31  | async function createTestUser(options: {
  32  |   email: string;
  33  |   role: string;
  34  |   accountStatus?: string;
  35  |   blocked?: boolean;
  36  | }) {
  37  |   const supabase = supabaseAdmin();
  38  |   const { data, error } = await supabase
  39  |     .from('app_user')
  40  |     .insert({
  41  |       first_name: 'Playwright',
  42  |       last_name: 'Test',
  43  |       email: options.email,
  44  |       password_hash: await bcrypt.hash('@ValidPass1', 12),
  45  |       role_id: await roleId(options.role),
  46  |       account_status: options.accountStatus ?? 'active',
  47  |       is_blocked: options.blocked ?? false,
  48  |       must_change_password: false,
  49  |     })
  50  |     .select('user_id')
  51  |     .single();
  52  |   if (error) throw new Error(`Could not create test user: ${error.message}`);
  53  |   return data.user_id as number;
  54  | }
  55  | 
  56  | async function deleteTestUsers(emails: string[]) {
  57  |   if (emails.length === 0) return;
  58  |   const { error } = await supabaseAdmin()
  59  |     .from('app_user')
  60  |     .delete()
  61  |     .in('email', emails);
> 62  |   if (error) throw new Error(`Could not clean test users: ${error.message}`);
      |                    ^ Error: Could not clean test users: TypeError: fetch failed
  63  | }
  64  | 
  65  | // React puts __reactProps$... on a DOM node once it has hydrated it. Typing before that can be wiped
  66  | // when hydration resets a controlled input, which made the sign-in click do nothing.
  67  | async function waitForHydration(page: import('@playwright/test').Page, selector: string) {
  68  |   await page.waitForFunction(
  69  |     (sel) => {
  70  |       const el = document.querySelector(sel);
  71  |       return !!el && Object.keys(el).some((k) => k.startsWith('__reactProps'));
  72  |     },
  73  |     selector
  74  |   );
  75  | }
  76  | 
  77  | async function login(page: import('@playwright/test').Page, account: { email: string; password: string }) {
  78  |   await page.goto('/login');
  79  |   await page.waitForLoadState('networkidle');
  80  |   await waitForHydration(page, '#loginPassword');
  81  |   await page.getByLabel('Email').fill(account.email);
  82  |   await page.locator('#loginPassword').fill(account.password);
  83  |   await page.getByRole('dialog', { name: 'Sign in to Hope ERP' }).getByRole('button', { name: 'Sign in', exact: true }).click();
  84  |   const verification = page.getByRole('heading', { name: 'Verify your identity' });
  85  |   const signInSuccess = page.getByText('Sign in successful');
  86  |   const step = await Promise.race([
  87  |     verification.waitFor({ state: 'visible' }).then(() => 'verify'),
  88  |     signInSuccess.waitFor({ state: 'visible' }).then(() => 'success'),
  89  |   ]);
  90  | 
  91  |   if (step === 'verify') {
  92  |     const demoCode = await page.locator('p', { hasText: 'Demo code:' }).locator('strong').textContent();
  93  |     if (!demoCode || !/^\d{6}$/.test(demoCode)) throw new Error('Verification code was not found.');
  94  |     for (let i = 0; i < 6; i++) {
  95  |       await page.getByLabel(`Digit ${i + 1}`).fill(demoCode[i]);
  96  |     }
  97  |     await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  98  |   }
  99  |   await expect(signInSuccess).toBeVisible();
  100 |   await page.getByRole('button', { name: 'Proceed to Dashboard' }).click();
  101 |   await expect(page).toHaveURL(/\/dashboard$/, { timeout: 30_000 });
  102 | }
  103 | 
  104 | async function openUserManagement(page: import('@playwright/test').Page) {
  105 |   await page.getByRole('link', { name: 'User Management' }).click();
  106 |   // /users loads every account from the database before it renders, so give the page time to settle.
  107 |   await page.waitForURL(/\/users$/, { timeout: 60_000 });
  108 |   await expect(page.getByText('User Management', { exact: true }).first()).toBeVisible();
  109 |   await expect(page.getByRole('button', { name: '+ Add User', exact: true })).toBeVisible();
  110 | }
  111 | 
  112 | // Clicks a button and waits for the PATCH /api/users/:id it sends. Both are set up together so the
  113 | // response can never be missed, and the real status is reported if the server answers with an error.
  114 | async function clickAndWaitForPatch(page: import('@playwright/test').Page, click: () => Promise<void>) {
  115 |   const [response] = await Promise.all([
  116 |     page.waitForResponse(
  117 |       (r) => /\/api\/users\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'PATCH',
  118 |       { timeout: 45_000 }
  119 |     ),
  120 |     click(),
  121 |   ]);
  122 |   expect(response.ok(), `PATCH ${response.url()} answered ${response.status()}: ${await response.text()}`).toBe(true);
  123 |   return response;
  124 | }
  125 | 
  126 | test.describe.configure({ mode: 'serial', timeout: 90_000 });
  127 | 
  128 | test.afterEach(async ({ page }, testInfo) => {
  129 |   const testName = testInfo.title
  130 |     .toLowerCase()
  131 |     .replace(/[^a-z0-9]+/g, '-')
  132 |     .replace(/^-|-$/g, '');
  133 |   const screenshotPath = path.join(
  134 |     __dirname,
  135 |     'screenshots',
  136 |     `${testName}-${testInfo.status}-${testedDate}.png`
  137 |   );
  138 | 
  139 |   await page.screenshot({ path: screenshotPath, fullPage: true });
  140 |   // Short fixed name: Playwright adds a long hash and the test title to this path, which overflowed Windows' limit.
  141 |   await testInfo.attach('screenshot', {
  142 |     path: screenshotPath,
  143 |     contentType: 'image/png',
  144 |   });
  145 | });
  146 | 
  147 | test('Superadmin adds a user', async ({ page }) => {
  148 |   const testEmail = `playwright.add.${Date.now()}@hope.erp.com`;
  149 |   try {
  150 |     await login(page, superAdmin);
  151 |     await openUserManagement(page);
  152 | 
  153 |     await page.getByRole('button', { name: '+ Add User', exact: true }).click();
  154 |     await page.getByLabel('First name').fill('Test');
  155 |     await page.getByLabel('Last name').fill('User');
  156 |     await page.getByLabel('Email').fill(testEmail);
  157 |     await page.getByLabel('Role').selectOption('user');
  158 |     // Adding a user hashes a password and writes several rows, so wait for the real response first.
  159 |     const [addResponse] = await Promise.all([
  160 |       page.waitForResponse(
  161 |         (r) => new URL(r.url()).pathname === '/api/users' && r.request().method() === 'POST',
  162 |         { timeout: 45_000 }
```