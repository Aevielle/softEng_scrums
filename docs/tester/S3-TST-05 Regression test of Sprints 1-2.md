# S3-TST-05: Sprint 1 and Sprint 2 Regression

## Latest refresh — 2026-12-06

**Branch:** `test/s3-tst-05-regression-refresh`, based on latest `main` (`d180528`).
**Environment:** Local placeholder Supabase settings only. No configured remote database was accessed.

| Test group | Result |
|---|---|
| Sprint 1–2 isolated unit suites | **Pass** — 25 suites, 297 tests |
| Database-dependent Sprint 1 unit suites (`auth/login`, `dashboard`) | **Fail / environment blocked** — 2 suites; 8 tests timed out and 2 passed while no local Supabase service was available |
| Database integration suites | **Fail / environment blocked** — 4 suites failed, 1 passed; requests could not reach local Supabase or find seeded test users |
| Browser E2E and manual cases | **Blocked / not run** — require a local test database and seeded accounts; the configured `.env.test` target is non-loopback |

The passing unit run covers authentication, session/route guards, registration/password validation, rights authorization, Customers, Products, price/delete/restore, and middleware. Its 25 suites passed all 297 tests. Exact command, from `web/`:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SESSION_SECRET = 'unit-test-session-secret-at-least-32'
.\node_modules\.bin\jest.cmd --runInBand --silent `
  src/test/unit/auth/guard.test.jsx `
  src/test/unit/auth/login.dberror.test.jsx `
  src/test/unit/auth/logout.test.jsx `
  src/test/unit/auth/oauth-decision.test.jsx `
  src/test/unit/auth/permissions.test.jsx `
  src/test/unit/auth/register.test.jsx `
  src/test/unit/auth/reset-password.test.jsx `
  src/test/unit/auth/rights-layout.test.jsx `
  src/test/unit/auth/session.test.jsx `
  src/test/unit/auth/set-password.test.jsx `
  src/test/unit/api/auth.guard.test.jsx `
  src/test/unit/api/rights-route.test.jsx `
  src/test/unit/api/per-right-permissions.test.jsx `
  src/test/unit/api/customers `
  src/test/unit/api/products `
  src/test/unit/middleware/proxy.test.jsx
```

The database-dependent unit attempt used the same local-only placeholder environment:

```powershell
.\node_modules\.bin\jest.cmd --runInBand --silent `
  src/test/unit/auth/login.test.jsx `
  src/test/unit/dashboard/dashboard.test.jsx
```

Result: **Fail / environment blocked** — 8 tests timed out and 2 passed. The integration attempt was `.\node_modules\.bin\jest.cmd --runInBand --silent src/test/integration`; it resulted in 4 failed suites, 1 passed suite, 8 failed tests and 1 passed test. The failures were connection/seed-data errors against the unavailable local endpoint, not verified product defects.

No new bug Issues were created for these environment failures. Previously reported User Management bugs #268–#272 are all closed. E2E and manual test cases remain incomplete; they were not run against the non-loopback `.env.test` project because those tests seed or mutate accounts and permissions. The S3-TST-05 issue remains blocked pending an authorized isolated test database and seeded accounts.

## Previous run — 2026-12-04

**Run date:** 2026-12-04
**Branch base:** `origin/main` at `d7d2d01`
**Scope:** Sprint 1 authentication, User Management and rights; Sprint 2 Customers, Products, price history and per-right authorization.

## Test files and run commands

The regression reference plans and the corresponding automated cases are:

| Area | Test plan / report | Automated coverage |
|---|---|---|
| Sprint 1 register/authentication | [S1-TST-01](./S1-TST-01%20Initial%20Test%20Plan.md), [S1-TST-02](./S1-TST-02%20Test%20Cases.md) | `web/src/test/unit/auth/`, `web/src/test/integration/auth/`, `web/src/test/e2e/login.spec.ts` |
| Sprint 1 User Management and role rights | [S1-TST-03](./S1-TST-03%20Test%20Cases.md), [S1-TST-04](./S1-TST-04%20Role%20Rights%20Test%20Matrix.md) | `web/src/test/e2e/user-man.spec.ts`, `web/src/test/e2e/role-rights.spec.ts`, `web/src/test/unit/api/per-right-permissions.test.jsx`, `web/src/test/unit/api/rights-route.test.jsx` |
| Sprint 2 Customers | [S2-TST-01](./S2-TST-01%20test%20cases.md), [S2-TST-03](./S2-TST-03%20test%20cases.md) | `web/src/test/unit/api/customers/`, `web/src/test/e2e/customers.spec.ts` |
| Sprint 2 Products and price history | [S2-TST-02](./S2-TST-02%20test%20cases.md), [S2-TST-03](./S2-TST-03%20test%20cases.md) | `web/src/test/unit/api/products/` |
| Sprint 2 bug follow-up | [S2-TST-05](./S2-TST-05%20Regression%20test%20of%20Sprint%201.md), [S2-TST-06](./S2-TST-06%20Bug%20reports%20and%20fix%20verification.md) | The targeted Jest command documented in S2-TST-06 |

No seeder or `npm test` pretest hook was run. It writes user accounts to the configured non-loopback `.env.test` project. No E2E or database integration test was run for the same reason.

## Results

| Test group | Result |
|---|---|
| All unit tests, attempted with local placeholder Supabase settings | **Fail / environment blocked** — 28 suites, 314 tests; 26 suites passed (306 tests), 2 suites failed (8 tests). |
| Sprint 1–2 unit tests, excluding the two database-dependent suites and the Sprint 3 helper suite | **Pass** — 25 suites, 296 tests. |
| Browser E2E and database integration | **Not run** — require the configured non-loopback test project and its seeded accounts. |
| Manual cases in the Sprint 1 and Sprint 2 plans | **Not run** — no live-account or test-database actions were authorized. |

### Exact commands

From the repository root, the first command ran the full unit directory with local placeholders. `dashboard.test.jsx` and `auth/login.test.jsx` attempted Supabase access and timed out because no local database was running; the command did not seed or contact the configured remote project.

```powershell
Set-Location 'web'
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit
```

Result: **Fail / environment blocked** — 26 suites passed, 2 failed; 306 tests passed and 8 timed out after the two suites could not reach a local Supabase service.

The isolated regression rerun excluded those two database-dependent suites and the Sprint 3 helper suite so its result is specific to Sprint 1 and Sprint 2:

```powershell
Set-Location 'web'
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit --testPathIgnorePatterns dashboard.test.jsx login.test.jsx departments-jobs.test.jsx
```

Result: **Pass** — 25 suites, 296 tests.

The 8 timeouts are test-environment failures, not verified application defects. No bug Issue was created from them. The five previously reported User Management bugs remain open and were not retested: #268 Add User, #269 edit User, #270 approve pending account, #271 Make Admin, and #272 last active Superadmin protection.

## Summary

The isolated unit-test subset passed. This is not a full Sprint 1–2 regression sign-off: manual cases, database integration, browser E2E, and the known User Management failures still need rerunning against an authorized, seeded test environment. Do not mark the full regression acceptance criterion complete until those tests have run and their outcomes are posted.
