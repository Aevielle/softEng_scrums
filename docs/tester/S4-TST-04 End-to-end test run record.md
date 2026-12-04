# S4-TST-04: End-to-End Test Run Record

## Status and blockers

**Overall result: Not run / blocked.** The configured test environment points to a non-loopback Supabase project. Registration, approval, role/right changes, sales, and payments would create or mutate remote account/data records, so this end-to-end flow was not run without an isolated local test database and explicit authorization. Reports are also absent from the current `main` snapshot; see [S4-TST-03 Report test cases](./S4-TST-03%20Report%20test%20cases.md).

No screenshots were captured because the flow was not executed. Do not attach real user credentials, session cookies, salary, or birth-date data to screenshots.

## Required setup before execution

- Start an isolated local Supabase test project and configure the app to use it.
- Use a disposable registration email and accounts; do not use production or personal data.
- Prepare an Admin/Superadmin who can approve the account and assign rights, plus demo customer, employee, product, and price-history fixtures.
- Merge and deploy the Sprint 4 report features to the same test environment.
- Save a screenshot after each completed milestone, with sensitive data redacted.

## Flow results

| ID | Step | Expected result | Result | Screenshot |
|---|---|---|---|---|
| E2E-01 | Register a new disposable account. | Registration completes and the account appears in the pending approval workflow. | Not run — remote account writes are not authorized. | Not captured |
| E2E-02 | Approve the pending account as an authorized administrator. | Account becomes approved and can proceed to login. | Not run — requires isolated test data. | Not captured |
| E2E-03 | Assign only the needed Sales and report rights. | Rights are saved and the account receives only the assigned modules/actions. | Not run — requires isolated test data. | Not captured |
| E2E-04 | Log in as the approved account and verify visible modules and direct server authorization. | Login succeeds; allowed pages work; unassigned pages/actions are refused by the server. | Not run — requires isolated test accounts. | Not captured |
| E2E-05 | Create a sale header and add a product line with a known effective price. | Sale and line are saved; line/sale totals use the price effective on the sales date. | Not run — requires isolated test data. | Not captured |
| E2E-06 | Add a payment that does not exceed the sale balance. | Payment is saved; Paid and Balance reconcile to the sale total. | Not run — requires isolated test data. | Not captured |
| E2E-07 | Run the applicable report and reconcile it to the created sale/payment. | Report opens with the assigned right and reflects the same sale totals and filters. | Blocked — report features are not present on current `main`. | Not captured |
| E2E-08 | Review the full journey and capture milestone screenshots. | All steps have Pass/Fail outcomes and screenshots, with no sensitive values exposed. | Not run — prerequisite steps were not executed. | Not captured |

## Summary

The end-to-end acceptance flow cannot be marked complete. No application failures were observed because no steps were run; this is an environment/feature blocker, not a confirmed product defect. Re-run the full sequence in an isolated local environment after report features are available, record each actual result, attach the screenshots, and create separate bug Issues for any failures.
