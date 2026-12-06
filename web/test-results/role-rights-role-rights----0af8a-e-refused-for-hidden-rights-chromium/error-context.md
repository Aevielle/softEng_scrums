# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: role-rights.spec.ts >> role rights - real registered and approved accounts >> User direct API requests are refused for hidden rights
- Location: src\test\e2e\role-rights.spec.ts:163:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 500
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
              - generic [ref=f1e151]: 3:19 AM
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
                - time [ref=f1e217]: 2026-12-07 03:19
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
  102 |   test('User with no additional rights sees only default business modules', async ({ page }) => {
  103 |     await login(page, users.regularUser);
  104 |     for (const label of ['Customers', 'Products', 'Sales']) {
  105 |       await expect(page.getByRole('link', { name: label, exact: true })).toBeVisible();
  106 |     }
  107 |     for (const label of ['Human Resources', 'Reports', 'User Management', 'System Settings']) {
  108 |       await expect(page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
  109 |     }
  110 |   });
  111 | 
  112 |   test('Superadmin sees customer right buttons', async ({ page }) => {
  113 |     await login(page, users.superadmin);
  114 |     await page.goto('/customers');
  115 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toBeVisible();
  116 |   });
  117 | 
  118 |   test('Admin sees customer right buttons', async ({ page }) => {
  119 |     await login(page, users.admin);
  120 |     await page.goto('/customers');
  121 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toBeVisible();
  122 |   });
  123 | 
  124 |   test('User with no additional rights cannot open hidden modules or actions directly', async ({ page }) => {
  125 |     await login(page, users.regularUser);
  126 | 
  127 |     await page.goto('/customers');
  128 |     await expect(page).toHaveURL(/\/customers$/);
  129 |     await expect(page.getByRole('button', { name: '+ Add Customer', exact: true })).toHaveCount(0);
  130 |     await expect(page.getByRole('button', { name: 'Edit', exact: true })).toHaveCount(0);
  131 | 
  132 |     const listCustomers = await page.request.get('/api/customers');
  133 |     expect(listCustomers.status()).toBe(200);
  134 |     const addCustomer = await page.request.post('/api/customers', {
  135 |       data: { custname: 'Denied E2E Customer', address: 'Test address', payterm: 'COD' },
  136 |     });
  137 |     expect(addCustomer.status()).toBe(403);
  138 | 
  139 |     await page.goto('/hr');
  140 |     await expect(page).toHaveURL(/\/dashboard\?denied=hr/);
  141 |     await page.goto('/reports');
  142 |     await expect(page).toHaveURL(/\/dashboard\?denied=reports/);
  143 |     await page.goto('/users');
  144 |     await expect(page).toHaveURL(/\/dashboard\?denied=users/);
  145 |   });
  146 | 
  147 |   test('Superadmin direct API requests are allowed', async ({ page }) => {
  148 |     await login(page, users.superadmin);
  149 |     const superadminCustomers = await page.request.get('/api/customers');
  150 |     expect(superadminCustomers.status()).toBe(200);
  151 |     const superadminUsers = await page.request.get('/api/users');
  152 |     expect(superadminUsers.status()).toBe(200);
  153 |   });
  154 | 
  155 |   test('Admin direct API requests are allowed', async ({ page }) => {
  156 |     await login(page, users.admin);
  157 |     const adminCustomers = await page.request.get('/api/customers');
  158 |     expect(adminCustomers.status()).toBe(200);
  159 |     const adminUsers = await page.request.get('/api/users');
  160 |     expect(adminUsers.status()).toBe(200);
  161 |   });
  162 | 
  163 |   test('User direct API requests are refused for hidden rights', async ({ page }) => {
  164 |     await login(page, users.regularUser);
  165 |     const userCustomers = await page.request.get('/api/customers');
  166 |     expect(userCustomers.status()).toBe(200);
  167 |     const userProducts = await page.request.get('/api/products');
> 168 |     expect(userProducts.status()).toBe(200);
      |                                   ^ Error: expect(received).toBe(expected) // Object.is equality
  169 |     const userSales = await page.request.get('/api/sales');
  170 |     expect(userSales.status()).toBe(200);
  171 |     const userUsers = await page.request.get('/api/users');
  172 |     expect(userUsers.status()).toBe(403);
  173 |     const report = await page.request.get('/api/reports/top-customers');
  174 |     expect(report.status()).toBe(403);
  175 |   });
  176 | });
  177 | 
```