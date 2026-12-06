# S4-TST-04: End-to-End Test Run Record

## Latest refresh — 2026-12-07

**Branch:** `test/s4-tst-04-e2e-flow-refresh`, based on latest `main` (`6fd5188`).
**Overall result: Not run / blocked.** Sales, payments, and reports are present on the latest `main`, but no isolated local Supabase-compatible backend is available. Per instruction, Docker was not used. No local Supabase CLI or PostgreSQL tools/services are available, and the local app/database ports are not listening. The configured `web/.env.test` target is non-loopback and was not accessed.

No accounts or business records were created or changed. No screenshots were captured because the flow could not safely start. This is an environment blocker, not a confirmed application failure.

## Status and blockers

Registration, approval, role/right changes, sales, and payments require an isolated test backend. The only configured environment is non-loopback; it was not used for these mutating steps. Do not attach real user credentials, session cookies, salary, or birth-date data to screenshots.

## Required setup before execution

- Provision an isolated local Supabase-compatible test backend without Docker and configure the app through the approved local secret mechanism.
- Use a disposable registration email and accounts; do not use production or personal data.
- Prepare an Admin/Superadmin who can approve the account and assign rights, plus demo customer, employee, product, and price-history fixtures.
- Ensure the Sprint 4 features are available in that same test environment.
- Save a screenshot after each completed milestone, with sensitive data redacted.

## Flow results

| ID | Step | Expected result | Result | Screenshot |
|---|---|---|---|---|
| E2E-01 | Register a new disposable account. | Registration completes and the account appears in the pending approval workflow. | Not run — no isolated local auth/database service. | Not captured |
| E2E-02 | Approve the pending account as an authorized administrator. | Account becomes approved and can proceed to login. | Not run — no isolated test backend. | Not captured |
| E2E-03 | Assign only the needed Sales and report rights. | Rights are saved and the account receives only the assigned modules/actions. | Not run — no isolated test backend. | Not captured |
| E2E-04 | Log in as the approved account and verify visible modules and direct server authorization. | Login succeeds; allowed pages work; unassigned pages/actions are refused by the server. | Not run — no isolated test accounts/backend. | Not captured |
| E2E-05 | Create a sale header and add a product line with a known effective price. | Sale and line are saved; line/sale totals use the price effective on the sales date. | Not run — no isolated test backend. | Not captured |
| E2E-06 | Add a payment that does not exceed the sale balance. | Payment is saved; Paid and Balance reconcile to the sale total. | Not run — no isolated test backend. | Not captured |
| E2E-07 | Run the applicable report and reconcile it to the created sale/payment. | Report opens with the assigned right and reflects the same sale totals and filters. | Not run — report code is present, but no isolated test data/backend. | Not captured |
| E2E-08 | Review the full journey and capture milestone screenshots. | All steps have Pass/Fail outcomes and screenshots, with no sensitive values exposed. | Not run — prerequisite steps were not executed. | Not captured |

## Summary

The end-to-end acceptance flow cannot be marked complete. All Sprint 4 features are present in the current `main`, but no local test backend is available; Docker was not used and the configured non-loopback environment was left untouched. No application failures were observed because no steps were run. Keep the issue blocked until an isolated local backend is provisioned, then run the full sequence, record actual Pass/Fail results, attach redacted screenshots, and create a separate bug Issue for each confirmed failure.
