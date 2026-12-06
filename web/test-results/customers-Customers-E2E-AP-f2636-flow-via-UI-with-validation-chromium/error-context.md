# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: customers.spec.ts >> Customers E2E & API Specification (S2-TST-01) >> CUS-13 & CUS-14: Adding a customer flow via UI with validation
- Location: src\test\e2e\customers.spec.ts:223:3

# Error details

```
Error: {"code":"SERVER_ERROR","message":"Something went wrong. Please try again."}

expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 500
```

# Test source

```ts
  156 |   });
  157 | 
  158 |   test('CUS-25: A User sees no Status or Stamp in the UI', async ({ page }) => {
  159 |     let testStatus: 'pass' | 'fail' = 'fail';
  160 |     try {
  161 |       // Ensure regular user has the Add Customer right so /customers page can be opened
  162 |       await grantCustomerRightToUser(users.regularUser.email);
  163 | 
  164 |       // 1. Sign in as User
  165 |       await login(page, users.regularUser);
  166 | 
  167 |       // 2. Open Customers
  168 |       await page.goto('/customers');
  169 |       await page.waitForLoadState('networkidle');
  170 |       await expect(page).toHaveURL(/\/customers$/);
  171 | 
  172 |       // 3. Review columns and filters:
  173 |       // No Status column in table headers
  174 |       await expect(page.locator('thead th', { hasText: /^Status$/i })).toHaveCount(0);
  175 |       // No Stamp column in table headers
  176 |       await expect(page.locator('thead th', { hasText: /^Stamp$/i })).toHaveCount(0);
  177 |       // No Status filter tabs (Active, Inactive, All tabs)
  178 |       await expect(page.locator('[role="tablist"]')).toHaveCount(0);
  179 |       // No Status cards / Customer totals
  180 |       await expect(page.locator('section[aria-label="Customer totals"]')).toHaveCount(0);
  181 | 
  182 |       testStatus = 'pass';
  183 |     } finally {
  184 |       await saveScreenshot(page, 'CUS-25-user-no-status-stamp', testStatus);
  185 |     }
  186 |   });
  187 | 
  188 |   test('CUS-03 & CUS-06: Admin sees Status, Stamp, totals and can filter by status', async ({ page }) => {
  189 |     let testStatus: 'pass' | 'fail' = 'fail';
  190 |     try {
  191 |       // 1. Sign in as Admin
  192 |       await login(page, users.admin);
  193 | 
  194 |       // 2. Open Customers
  195 |       await page.goto('/customers');
  196 |       await page.waitForLoadState('networkidle');
  197 |       await expect(page).toHaveURL(/\/customers$/);
  198 | 
  199 |       // Admin sees Status and Stamp table headers
  200 |       await expect(page.locator('thead th', { hasText: /^Status$/i })).toBeVisible();
  201 |       await expect(page.locator('thead th', { hasText: /^Stamp$/i })).toBeVisible();
  202 | 
  203 |       // Admin sees Customer totals section
  204 |       await expect(page.locator('section[aria-label="Customer totals"]')).toBeVisible();
  205 | 
  206 |       // Admin sees Status filter tabs (Active, Inactive, All)
  207 |       const tabs = page.locator('[role="tablist"]');
  208 |       await expect(tabs).toBeVisible();
  209 |       await expect(page.getByRole('tab', { name: /^Active/i })).toBeVisible();
  210 |       await expect(page.getByRole('tab', { name: /^Inactive/i })).toBeVisible();
  211 |       await expect(page.getByRole('tab', { name: /^All/i })).toBeVisible();
  212 | 
  213 |       // Click Active tab and verify filter operates
  214 |       await page.getByRole('tab', { name: /^Active/i }).click();
  215 |       await expect(page.getByRole('tab', { name: /^Active/i })).toHaveAttribute('aria-selected', 'true');
  216 | 
  217 |       testStatus = 'pass';
  218 |     } finally {
  219 |       await saveScreenshot(page, 'CUS-03-CUS-06-admin-status-stamp-filter', testStatus);
  220 |     }
  221 |   });
  222 | 
  223 |   test('CUS-13 & CUS-14: Adding a customer flow via UI with validation', async ({ page }) => {
  224 |     let testStatus: 'pass' | 'fail' = 'fail';
  225 |     try {
  226 |       // 1. Sign in as Admin
  227 |       await login(page, users.admin);
  228 |       await page.goto('/customers');
  229 |       await page.waitForLoadState('networkidle');
  230 | 
  231 |       // 2. Click Add Customer button
  232 |       const addBtn = page.getByRole('button', { name: '+ Add Customer', exact: true });
  233 |       await expect(addBtn).toBeVisible();
  234 |       await addBtn.click();
  235 | 
  236 |       // Dialog appears
  237 |       const dialog = page.getByRole('dialog');
  238 |       await expect(dialog).toBeVisible();
  239 |       await expect(dialog.getByRole('heading', { name: /Add customer/i })).toBeVisible();
  240 | 
  241 |       // CUS-14: Empty submission validation
  242 |       await dialog.getByRole('button', { name: 'Save customer', exact: true }).click();
  243 |       await expect(page.getByText(/Please fill in:/i)).toBeVisible();
  244 | 
  245 |       // CUS-13: Fill valid customer data (starts with E2E-)
  246 |       await dialog.locator('#cf-name').fill('E2E-Acme Testing');
  247 |       await dialog.locator('#cf-address').fill('123 Test Street, Suite 400');
  248 |       await dialog.locator('#cf-terms').selectOption('COD');
  249 | 
  250 |       const [response] = await Promise.all([
  251 |         page.waitForResponse(
  252 |           (r) => new URL(r.url()).pathname === '/api/customers' && r.request().method() === 'POST'
  253 |         ),
  254 |         dialog.getByRole('button', { name: 'Save customer', exact: true }).click(),
  255 |       ]);
> 256 |       expect(response.status(), await response.text()).toBe(201);
      |                                                        ^ Error: {"code":"SERVER_ERROR","message":"Something went wrong. Please try again."}
  257 | 
  258 |       // Verify success notification and row appears in table
  259 |       await expect(page.getByText(/Customer .* added\./i)).toBeVisible();
  260 |       await expect(page.getByRole('cell', { name: 'E2E-Acme Testing' })).toBeVisible();
  261 | 
  262 |       testStatus = 'pass';
  263 |     } finally {
  264 |       await saveScreenshot(page, 'CUS-13-CUS-14-add-customer', testStatus);
  265 |     }
  266 |   });
  267 | });
  268 | 
```