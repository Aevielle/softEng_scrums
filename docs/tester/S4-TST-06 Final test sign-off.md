# S4-TST-06: Final Test Sign-off

## Overall readiness

**Not ready for presentation based on current test evidence.** The offline-capable unit suites passed, but the complete end-to-end sales-to-report flow has not been run, the report application feature is absent from the current `main` snapshot, and database-backed/manual cases remain unverified. This report is a status summary, not an approval to present the system as fully tested.

The test plans and regression record were merged into `main` through S4-TST-01 #302, S4-TST-02 #303, S4-TST-03 #304, S4-TST-04 #305, and S4-TST-05 #306. The sign-off PR #308 remains open.

## Test summary by module

| Module / sprint | What was verified | Result and remaining work |
|---|---|---|
| Sprint 1: authentication, User Management, rights | Unit regression on the current `main` snapshot; authentication/dashboard suites needing a live database were excluded from the offline-capable subset. | **Partial.** The full run has 8 timeouts/errors across `dashboard.test.jsx` and `auth/login.test.jsx` because local Supabase is unavailable. E2E/manual cases were not run. |
| Sprint 2: Customers, Products, price history | Unit regression, including updated customer-balance fixtures and tests. | **Partial.** Offline-capable unit tests pass; manual and database integration cases were not run. |
| Sprint 3: HR, employee/job history | Unit regression includes the available HR and job-history helper/API tests. | **Partial.** Manual authorization/data cases were not run. Future-effective job history remains an open known bug (#299) and was not retested here. |
| Sprint 4: Sales and historical pricing | 12 sales helper tests pass in #302; the merged test plan covers list/search, sale/line validation, line totals, and price selection by sales date. | **Partial.** Sales list/database writes, real price-as-of-date behavior, and line add/edit/delete were not manually exercised. |
| Sprint 4: Payments and balances | 13 payment helper tests pass in #303; the merged plan covers payment validation, OR numbers, filters, and centavo arithmetic. | **Partial.** Payment writes, missing-sale refusal, sale/customer balance views, and deleted-record behavior were not manually exercised. |
| Sprint 4: Reports | A twelve-case test plan is prepared in #304. | **Blocked.** Report screens, routes, and query services are absent from current `main`; demo-data, date-range, Top N, rights, print/PDF, and reconciliation tests could not run. |
| Sprint 4: Register-to-reports E2E | The complete flow and screenshot requirements are documented in #305. | **Blocked / not run.** The configured test project is remote, and no isolated test environment was available or authorized; reports are also missing. No screenshots were captured. |
| Sprint 1–4 automated unit regression | Latest `main`: 31 offline-capable suites passed, 411 tests; includes sales/payment helper tests. | **Partial.** Full run: 31 suites passed, 2 database-dependent suites failed with 8 timeouts/errors; 413 tests passed, 8 failed (421 total) because local Supabase is unavailable. See #306 for the original regression record. |

## Bugs and fixes

### Fixed in this work

- Updated three customer unit-test files to provide the balance fields and `v_customer_payment_balances` responses required by the S4 customer-balance implementation. The targeted rerun passed: 3 suites, 37 tests. No application behavior was changed.
- No new product defect was confirmed during this regression, and no new bug Issue was created from an environment timeout or stale test fixture.

### Still open

- #268 — Add User E2E times out during login and confirmation.
- #269 — Editing a User hangs in the saving state.
- #270 — Approving a pending User does not complete.
- #271 — Make Admin does not update the User role.
- #272 — Last-Superadmin block request times out.
- #299 — Future-effective job history is shown as current.

These six issues were verified as open during regression preparation. They were not retested or fixed by this work.

## Conditions required for sign-off

1. Merge and deploy the missing Sprint 4 report features to the isolated test environment.
2. Provide an isolated local/test Supabase project and disposable accounts/fixtures.
3. Rerun the two blocked unit suites, manual cases, report checks, and the complete registration-to-report E2E flow; capture redacted screenshots.
4. Retest the outstanding bug Issues and record their verified outcomes.
5. Rerun full regression after those fixes and features are merged.

Until those conditions are met, the acceptance criterion for presentation readiness remains **No**.
