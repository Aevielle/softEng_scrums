# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: role-rights.spec.ts >> role rights - real registered and approved accounts >> User with no granted rights sees no business or administration menus
- Location: src\test\e2e\role-rights.spec.ts:102:3

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByRole('link', { name: 'Customers', exact: true })
Expected: 0
Received: 1
Timeout:  20000ms

Call log:
  - Expect "toHaveCount" getByRole('link', { name: 'Customers', exact: true }) with timeout 20000ms
  - waiting for getByRole('link', { name: 'Customers', exact: true })
    42 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - generic [ref=f1e2]:
    - complementary [ref=f1e3]:
      - generic [ref=f1e4]:
        - generic [ref=f1e5]: H
        - generic [ref=f1e6]: Hope, Inc. ERP
      - navigation "Main" [ref=f1e7]:
        - link "Dashboard" [ref=f1e8] [cursor=pointer]:
          - /url: /dashboard
        - generic [ref=f1e16]:
          - paragraph [ref=f1e17]: Modules
          - link "Customers" [ref=f1e18] [cursor=pointer]:
            - /url: /customers
          - link "Products" [ref=f1e23] [cursor=pointer]:
            - /url: /products
          - link "Sales" [ref=f1e28] [cursor=pointer]:
            - /url: /sales
        - generic [ref=f1e33]:
          - paragraph [ref=f1e34]: Account
          - link "My Profile" [ref=f1e35] [cursor=pointer]:
            - /url: /profile
      - button "Collapse sidebar" [expanded] [ref=f1e41] [cursor=pointer]
    - main [ref=f1e44]:
      - generic [ref=f1e45]:
        - heading "Dashboard" [level=1] [ref=f1e47]
        - generic [ref=f1e48]:
          - button "Toggle theme" [ref=f1e49] [cursor=pointer]
          - generic [ref=f1e52]: User
          - button "Notifications" [ref=f1e54] [cursor=pointer]
          - button "Profile menu" [ref=f1e58] [cursor=pointer]
      - generic [ref=f1e63]:
        - generic [ref=f1e64]:
          - generic [ref=f1e65]:
            - heading "Welcome back, Regular!" [level=2] [ref=f1e66]
            - paragraph [ref=f1e67]: You have access to the core modules assigned to you. Contact an Admin for elevated permissions.
          - region "Overview" [ref=f1e68]:
            - generic [ref=f1e69]:
              - generic [ref=f1e70]: Total Customers
              - strong [ref=f1e71]: "86"
              - generic [ref=f1e72]: active in the list
            - generic [ref=f1e73]:
              - generic [ref=f1e74]: Products
              - strong [ref=f1e75]: "61"
              - generic [ref=f1e76]: active in the list
            - generic [ref=f1e77]:
              - generic [ref=f1e78]: Open Orders
              - strong [ref=f1e79]: "94"
              - generic [ref=f1e80]: ↑ 8% vs last week
            - generic [ref=f1e81]:
              - generic [ref=f1e82]: Revenue (MTD)
              - strong [ref=f1e83]: $84.2k
              - generic [ref=f1e84]: ↑ 18% vs last month
          - generic [ref=f1e85]:
            - generic [ref=f1e86]:
              - heading "Quick Actions" [level=3] [ref=f1e87]
              - generic [ref=f1e88]: 3 of 5 modules granted
            - generic [ref=f1e89]:
              - link [ref=f1e90] [cursor=pointer]:
                - /url: /customers
                - generic [ref=f1e91]:
                  - text: View Customers
                  - paragraph [ref=f1e92]: 86 active customers
              - link [ref=f1e96] [cursor=pointer]:
                - /url: /products
                - generic [ref=f1e97]:
                  - text: Manage Products
                  - paragraph [ref=f1e98]: 61 in catalog
              - generic "You do not have rights for this module" [ref=f1e102]:
                - generic [ref=f1e103]:
                  - text: Human Resources
                  - paragraph [ref=f1e104]: No access yet
              - link [ref=f1e109] [cursor=pointer]:
                - /url: /sales
                - generic [ref=f1e110]:
                  - text: Sales Pipeline
                  - paragraph [ref=f1e111]: 3 open orders
              - generic "You do not have rights for this module" [ref=f1e115]:
                - generic [ref=f1e116]:
                  - text: View Reports
                  - paragraph [ref=f1e117]: No access yet
          - generic [ref=f1e122]:
            - generic [ref=f1e123]:
              - generic [ref=f1e124]:
                - heading "Sales overview" [level=3] [ref=f1e125]
                - generic [ref=f1e126]: ▲ 177% vs previous week
              - img "Sales overview" [ref=f1e127]:
                - generic [ref=f1e130]: 10-01
                - generic [ref=f1e132]: 10-05
                - generic [ref=f1e134]: 10-08
            - generic [ref=f1e136]:
              - heading "Revenue by product" [level=3] [ref=f1e138]
              - img "Revenue by product" [ref=f1e139]:
                - generic [ref=f1e140]: P-001
                - generic [ref=f1e142]: P-005
                - generic [ref=f1e144]: P-003
                - generic [ref=f1e146]: P-002
        - generic [ref=f1e148]:
          - generic [ref=f1e149]:
            - generic [ref=f1e150]:
              - generic [ref=f1e151]: 2:45 AM
              - text: Monday, December 7, 2026
            - generic [ref=f1e152]: Night
          - region "Calendar" [ref=f1e156]:
            - generic [ref=f1e157]:
              - generic [ref=f1e158]: December 2026
              - generic [ref=f1e159]:
                - button "Previous month" [ref=f1e160] [cursor=pointer]
                - button "Next month" [ref=f1e163] [cursor=pointer]
            - generic [ref=f1e166]:
              - generic [ref=f1e167]: Mon
              - generic [ref=f1e168]: Tue
              - generic [ref=f1e169]: Wed
              - generic [ref=f1e170]: Thu
              - generic [ref=f1e171]: Fri
              - generic [ref=f1e172]: Sat
              - generic [ref=f1e173]: Sun
              - generic [ref=f1e175]: "1"
              - generic [ref=f1e176]: "2"
              - generic [ref=f1e177]: "3"
              - generic [ref=f1e178]: "4"
              - generic [ref=f1e179]: "5"
              - generic [ref=f1e180]: "6"
              - generic [ref=f1e181]: "7"
              - generic [ref=f1e182]: "8"
              - generic [ref=f1e183]: "9"
              - generic [ref=f1e184]: "10"
              - generic [ref=f1e185]: "11"
              - generic [ref=f1e186]: "12"
              - generic [ref=f1e187]: "13"
              - generic [ref=f1e188]: "14"
              - generic [ref=f1e189]: "15"
              - generic [ref=f1e190]: "16"
              - generic [ref=f1e191]: "17"
              - generic [ref=f1e192]: "18"
              - generic [ref=f1e193]: "19"
              - generic [ref=f1e194]: "20"
              - generic [ref=f1e195]: "21"
              - generic [ref=f1e196]: "22"
              - generic [ref=f1e197]: "23"
              - generic [ref=f1e198]: "24"
              - generic [ref=f1e199]: "25"
              - generic [ref=f1e200]: "26"
              - generic [ref=f1e201]: "27"
              - generic [ref=f1e202]: "28"
              - generic [ref=f1e203]: "29"
              - generic [ref=f1e204]: "30"
              - generic [ref=f1e205]: "31"
            - paragraph [ref=f1e206]: Shaded days have sales.
          - generic [ref=f1e207]:
            - generic [ref=f1e208]:
              - heading "Recent activity" [level=3] [ref=f1e209]
              - button "Delete all" [ref=f1e210] [cursor=pointer]
            - generic [ref=f1e213]:
              - generic [ref=f1e214]:
                - generic [ref=f1e215]:
                  - text: Regular
                  - generic [ref=f1e216]: User
                  - text: signed in
                - time [ref=f1e217]: 2026-12-07 02:45
              - button "Delete" [ref=f1e218] [cursor=pointer]
            - button "View all (1)" [ref=f1e222] [cursor=pointer]
      - generic [ref=f1e224]:
        - generic [ref=f1e225]:
          - generic [ref=f1e226]: H
          - generic [ref=f1e227]: Hope, Inc.
        - generic [ref=f1e228]:
          - generic [ref=f1e229]: © 2026 Hope, Inc. ERP
          - button "Privacy" [ref=f1e230] [cursor=pointer]
          - button "Support" [ref=f1e231] [cursor=pointer]
  - button "Open Next.js Dev Tools" [ref=f1e237] [cursor=pointer]
  - alert [ref=f1e241]
```

# Test source

```ts
  5   | import dotenv from 'dotenv';
  6   | import users from '../test-users.json';
  7   | 
  8   | const testedDate = new Date().toISOString().slice(0, 10);
  9   | 
  10  | async function login(page: import('@playwright/test').Page, account: { email: string; password: string }) {
  11  |   await page.goto('/login');
  12  |   await page.waitForLoadState('networkidle');
  13  |   await page.getByLabel('Email').fill(account.email);
  14  |   await page.locator('#loginPassword').fill(account.password);
  15  |   await page.getByRole('dialog', { name: 'Sign in to Hope ERP' }).getByRole('button', { name: 'Sign in', exact: true }).click();
  16  |   const verification = page.getByRole('heading', { name: 'Verify your identity' });
  17  |   await Promise.race([
  18  |     verification.waitFor({ state: 'visible' }).then(() => 'verify'),
  19  |     page.getByText('Sign in successful').waitFor({ state: 'visible' }).then(() => 'success'),
  20  |   ]);
  21  | 
  22  |   if (await verification.isVisible()) {
  23  |     const demoCode = await page.locator('p', { hasText: 'Demo code:' }).locator('strong').textContent();
  24  |     if (!demoCode || !/^\d{6}$/.test(demoCode)) throw new Error('Verification code was not found.');
  25  |     for (let i = 0; i < 6; i++) {
  26  |       await page.getByLabel(`Digit ${i + 1}`).fill(demoCode[i]);
  27  |     }
  28  |     await page.getByRole('button', { name: 'Verify code', exact: true }).click();
  29  |   }
  30  | 
  31  |   await expect(page.getByText('Sign in successful')).toBeVisible();
  32  |   await page.getByRole('button', { name: 'Proceed to Dashboard' }).click();
  33  |   await page.goto('/dashboard');
  34  |   await expect(page).toHaveURL(/\/dashboard$/);
  35  | }
  36  | 
  37  | test.describe('role rights - real registered and approved accounts', () => {
  38  |   test.describe.configure({ mode: 'serial', timeout: 60_000 });
  39  | 
  40  |   test.afterEach(async ({ page }, testInfo) => {
  41  |     const testName = testInfo.title
  42  |       .toLowerCase()
  43  |       .replace(/[^a-z0-9]+/g, '-')
  44  |       .replace(/^-|-$/g, '');
  45  |     const screenshotPath = path.join(
  46  |       __dirname,
  47  |       'screenshots',
  48  |       `${testName}-${testInfo.status}-${testedDate}.png`
  49  |     );
  50  | 
  51  |     await mkdir(path.dirname(screenshotPath), { recursive: true });
  52  |     await page.screenshot({ path: screenshotPath, fullPage: true });
  53  |     await testInfo.attach(`${testName}-${testInfo.status}`, {
  54  |       path: screenshotPath,
  55  |       contentType: 'image/png',
  56  |     });
  57  |   });
  58  | 
  59  |   test.beforeAll(async () => {
  60  |     dotenv.config({ path: '.env.test', quiet: true });
  61  |     const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  62  |     const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  63  |     if (!supabaseUrl || !serviceRoleKey) throw new Error('Missing Supabase test environment variables.');
  64  | 
  65  |     const supabase = createClient(supabaseUrl, serviceRoleKey);
  66  |     const { data: user } = await supabase
  67  |       .from('app_user')
  68  |       .select('user_id')
  69  |       .eq('email', users.regularUser.email)
  70  |       .maybeSingle();
  71  |     if (!user) throw new Error('Regular test account was not found.');
  72  | 
  73  |     const { error } = await supabase
  74  |       .from('user_permission')
  75  |       .delete()
  76  |       .eq('user_id', user.user_id);
  77  |     if (error) throw new Error(`Could not clear User rights: ${error.message}`);
  78  |   });
  79  | 
  80  |   test('Superadmin sees all modules and administration menus', async ({ page }) => {
  81  |     await login(page, users.superadmin);
  82  |     await expect(page.getByRole('link', { name: 'Customers', exact: true })).toBeVisible();
  83  |     await expect(page.getByRole('link', { name: 'Products', exact: true })).toBeVisible();
  84  |     await expect(page.getByRole('link', { name: 'Human Resources', exact: true })).toBeVisible();
  85  |     await expect(page.getByRole('link', { name: 'Sales', exact: true })).toBeVisible();
  86  |     await expect(page.getByRole('link', { name: 'Reports', exact: true })).toBeVisible();
  87  |     await expect(page.getByRole('link', { name: 'User Management', exact: true })).toBeVisible();
  88  |     await expect(page.getByRole('link', { name: 'System Settings', exact: true })).toBeVisible();
  89  |   });
  90  | 
  91  |   test('Admin sees business modules and User Management but not System Settings', async ({ page }) => {
  92  |     await login(page, users.admin);
  93  |     await expect(page.getByRole('link', { name: 'Customers', exact: true })).toBeVisible();
  94  |     await expect(page.getByRole('link', { name: 'Products', exact: true })).toBeVisible();
  95  |     await expect(page.getByRole('link', { name: 'Human Resources', exact: true })).toBeVisible();
  96  |     await expect(page.getByRole('link', { name: 'Sales', exact: true })).toBeVisible();
  97  |     await expect(page.getByRole('link', { name: 'Reports', exact: true })).toBeVisible();
  98  |     await expect(page.getByRole('link', { name: 'User Management', exact: true })).toBeVisible();
  99  |     await expect(page.getByRole('link', { name: 'System Settings', exact: true })).toHaveCount(0);
  100 |   });
  101 | 
  102 |   test('User with no granted rights sees no business or administration menus', async ({ page }) => {
  103 |     await login(page, users.regularUser);
  104 |     for (const label of ['Customers', 'Products', 'Human Resources', 'Sales', 'Reports', 'User Management', 'System Settings']) {
> 105 |       await expect(page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
      |                                                                          ^ Error: expect(locator).toHaveCount(expected) failed
  106 |     }
  107 |   });
  108 | 
  109 |   test('Superadmin sees customer right buttons', async ({ page }) => {
  110 |     await login(page, users.superadmin);
  111 |     await page.goto('/customers');
  112 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toBeVisible();
  113 |   });
  114 | 
  115 |   test('Admin sees customer right buttons', async ({ page }) => {
  116 |     await login(page, users.admin);
  117 |     await page.goto('/customers');
  118 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toBeVisible();
  119 |   });
  120 | 
  121 |   test('User with no rights cannot open hidden modules or actions directly', async ({ page }) => {
  122 |     await login(page, users.regularUser);
  123 | 
  124 |     await page.goto('/customers');
  125 |     await expect(page).toHaveURL(/\/dashboard\?denied=customers/);
  126 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toHaveCount(0);
  127 |     await expect(page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
  128 | 
  129 |     await page.goto('/users');
  130 |     await expect(page).toHaveURL(/\/dashboard\?denied=users/);
  131 |   });
  132 | 
  133 |   test('Superadmin direct API requests are allowed', async ({ page }) => {
  134 |     await login(page, users.superadmin);
  135 |     const superadminCustomers = await page.request.get('/api/customers');
  136 |     expect(superadminCustomers.status()).toBe(200);
  137 |     const superadminUsers = await page.request.get('/api/users');
  138 |     expect(superadminUsers.status()).toBe(200);
  139 |   });
  140 | 
  141 |   test('Admin direct API requests are allowed', async ({ page }) => {
  142 |     await login(page, users.admin);
  143 |     const adminCustomers = await page.request.get('/api/customers');
  144 |     expect(adminCustomers.status()).toBe(200);
  145 |     const adminUsers = await page.request.get('/api/users');
  146 |     expect(adminUsers.status()).toBe(200);
  147 |   });
  148 | 
  149 |   test('User direct API requests are refused for hidden rights', async ({ page }) => {
  150 |     await login(page, users.regularUser);
  151 |     const userCustomers = await page.request.get('/api/customers');
  152 |     expect(userCustomers.status()).toBe(403);
  153 |     const userProducts = await page.request.get('/api/products');
  154 |     expect(userProducts.status()).toBe(403);
  155 |     const userUsers = await page.request.get('/api/users');
  156 |     expect(userUsers.status()).toBe(403);
  157 |   });
  158 | });
  159 | 
```