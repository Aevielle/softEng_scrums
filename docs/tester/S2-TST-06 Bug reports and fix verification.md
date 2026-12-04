# S2-TST-06: Bug Reports and Fix Verification

**Run date:** 2026-12-04

**Branch base:** `main` at `a0d2a67201594f343411f594b8f215835ca063bb`

**Scope:** Sprint 2 customer, product, price-history, and per-right authorization API tests.

## Results

| Test group | Result |
|---|---|
| Customer and product API Jest suites, price validation, per-right permissions, and rights routes | **Pass** — 13 suites, 182 tests |
| Browser E2E | **Not run** — `web/.env.test` is unavailable in this environment. No seeder or test-database writes were run. |

**Command** (from the repository root):

```sh
cd web && NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_SERVICE_ROLE_KEY=unit-test-placeholder ./node_modules/.bin/jest --runInBand src/test/unit/api/customers src/test/unit/api/products src/test/unit/api/per-right-permissions.test.jsx src/test/unit/api/rights-route.test.jsx
```

The Supabase values above are local placeholders; the selected tests use mocked API/database dependencies.

## Bugs

- **Found in this rerun:** None.
- **Fixed and reverified:** The product soft-delete/restore stamp update documented in [S2-TST-03](./S2-TST-03%20test%20cases.md) was included in merged PR #247. The current passing suites include checks that deletion writes a `DELETED` stamp and restore writes an `EDITED` stamp.
- **Still open:** The five Sprint 1 regression bugs reported during S2-TST-05 remain open: #268 (Add User), #269 (edit User), #270 (approve pending account), #271 (Make Admin), and #272 (last active Superadmin protection). No merged fixes were found for these issues, so they have not been retested or closed.

## Follow-up

Rerun each affected User Management E2E case after its fix is merged and close its bug issue only after confirming the fix. Run the browser suite in the configured test environment before claiming full regression coverage.
