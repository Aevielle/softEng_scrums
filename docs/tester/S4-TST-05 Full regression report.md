# S4-TST-05: Full Regression Report

## Scope and status

This is a safe, automated unit-regression rerun across the current Sprint 1–4 code on `main`, plus the isolated sales/payment helper tests from the separate S4-TST-01 and S4-TST-02 branches. It is **not a complete Sprint 1–4 sign-off**: manual, database integration, and browser E2E cases were not run, and the Reports feature is not present on the current `main` snapshot.

No seeder or `npm test` pretest hook was run. Jest used local placeholder Supabase settings (`http://127.0.0.1:54321` and a placeholder service key), so it did not use the configured remote Supabase project.

## Results

| Test group | Result |
|---|---|
| Current `main` unit tests, excluding dashboard and login suites that require a running local Supabase service | **Pass** — 29 suites, 388 tests |
| Full current `main` unit run | **Fail / environment blocked** — 29 suites passed; 2 suites failed with 8 timeouts/errors because local Supabase was not running (`dashboard.test.jsx`, `auth/login.test.jsx`); 388 tests passed, 8 failed |
| Customer balance regression tests | **Pass** — 3 suites, 37 tests after updating mocks/fixtures for the S4 customer-balance view and required balance field |
| S4-TST-01 sales helper tests on its separate branch | **Pass** — 1 suite, 12 tests |
| S4-TST-02 payment helper tests on its separate branch | **Pass** — 1 suite, 13 tests |
| Manual test cases and database integration across Sprints 1–4 | **Not run** — require approved, isolated test accounts/data; no remote data was changed |
| Browser E2E from registration through reports | **Not run / blocked** — see [S4-TST-04 End-to-end test run record](./S4-TST-04%20End-to-end%20test%20run%20record.md) |
| Sprint 4 report checks | **Not run / blocked** — report pages, API routes, and query services are absent from current `main`; see [S4-TST-03 Report test cases](./S4-TST-03%20Report%20test%20cases.md) |

## Commands and exact results

From the repository root, the complete unit run was:

```powershell
Set-Location 'web'
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit
```

Result: **Fail / environment blocked** — 2 suites failed, 29 passed; 8 tests failed, 388 passed, 396 total. `dashboard/dashboard.test.jsx` and `auth/login.test.jsx` attempted database-backed behavior and timed out or received a fetch failure because no local Supabase service was running.

The offline-capable regression rerun used:

```powershell
Set-Location 'web'
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit --testPathIgnorePatterns dashboard.test.jsx login.test.jsx
```

Result: **Pass** — 29 suites, 388 tests.

The customer balance suites were verified directly after correcting fixtures for the S4 balance fields:

```powershell
Set-Location 'web'
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/customers/customers.filter.test.jsx src/test/unit/api/customers/customers.service.test.jsx src/test/unit/api/customers/customers.delete-restore.test.jsx
```

Result: **Pass** — 3 suites, 37 tests.

The separate Sprint 4 helper-test commands and results are:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/sales/sales.helpers.test.jsx
```

Result: **Pass** — 1 suite, 12 tests.

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/payments/payments.helpers.test.jsx
```

Result: **Pass** — 1 suite, 13 tests.

## Failures and outstanding bugs

The first full run exposed outdated customer unit-test fixtures: the S4 customer-balance change requires a `balance` value in filter rows and a `v_customer_payment_balances` response in service mocks. The fixtures/mocks were updated in this regression branch, and all 29 offline-capable suites now pass. This was a test-fixture mismatch, not a verified product failure.

No new product bug was confirmed by this run. The two remaining failing suites need a local Supabase test service and must be rerun before the full suite can pass. Existing open bug issues verified during this regression are #268, #269, #270, #271, #272, and #299; none was retested by this automated unit run.

## Summary

The 29 offline-capable unit suites passed, including customer balance regression and the separately verified S4 sales/payment helper tests. The full regression acceptance criterion is still **incomplete**: eight database-dependent unit tests, manual cases, database integration, browser E2E, and reports remain unverified. Do not treat this report as final presentation sign-off.
