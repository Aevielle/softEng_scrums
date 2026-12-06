# S4-TST-04: End-to-End Test Run Record

## Latest live run — 2026-12-07

**Branch:** `test/s4-tst-04-isolated-e2e`, based on `origin/main` (`bbbbbda`).
**Environment:** Isolated `web/.env.test-database` backend only. `.env.test` was not accessed or modified. No Docker was used. Temporary accounts and attempted records were cleaned up.

**Overall result: Blocked / incomplete.** The registration UI fails before creating the new account. A follow-up using a separately provisioned disposable User confirmed login and Sales page access, but creating a sale returns HTTP 500 because `sales.stamp` is missing. No sale was created, so the payment and new-sale report steps could not be completed.

| ID | Step | Result | Evidence / issue |
|---|---|---|---|
| E2E-01 | Register a new disposable account. | **Fail** — registration UI/API returned HTTP 500: `Default role "user" was not found in the role table.` The lookup matches two case-variant User roles; no account was inserted. | Bug #341. [Registration form](./screenshots/s4-tst-04/s4-tst-04-01-registration-form.png), [registration result](./screenshots/s4-tst-04/s4-tst-04-02-registration-result.png). |
| E2E-02 | Approve the pending account as an authorized administrator. | **Not run** — registration did not create an account to approve. | Blocked by E2E-01. |
| E2E-03 | Assign only the needed Sales and report rights. | **Not run in the registration flow.** A separate disposable account was given only the Sales rights needed to continue diagnosis, using the isolated database directly; it was removed afterward. | Does not count as acceptance of the approval/rights workflow. |
| E2E-04 | Log in as the approved account and verify visible modules and direct server authorization. | **Partial pass** — a separately provisioned active User logged in successfully (HTTP 200) and reached Sales. This was not the account from E2E-01. | [Sales page](./screenshots/s4-tst-04/s4-tst-04-03-sales-blocker.png). |
| E2E-05 | Create a sale header and add a product line with a known effective price. | **Fail / blocked** — the Sales page and New Sale form loaded, but saving returned HTTP 500. The isolated schema has no `sales.stamp` column; no transaction row was created. | Existing bug #337. [Before create](./screenshots/s4-tst-04/s4-tst-04-04-sales-before-create.png), [new-sale form](./screenshots/s4-tst-04/s4-tst-04-05-new-sale-form.png), [save result](./screenshots/s4-tst-04/s4-tst-04-06-sale-result.png). |
| E2E-06 | Add a payment that does not exceed the sale balance. | **Not run** — no sale was created. S4-TST-02 independently reproduced a payment persistence failure from the missing `payment.stamp` column; it is tracked under #337. | Blocked by E2E-05. |
| E2E-07 | Run the applicable report and reconcile it to the created sale/payment. | **Not run for this flow** — there is no newly created sale/payment to reconcile. The separate S4-TST-03 run covered live report data, rights, filters, and print/PDF; Product Master List remains blocked by #337. | Blocked by E2E-05/E2E-06. |
| E2E-08 | Review the full journey and capture milestone screenshots. | **Partial** — screenshots were captured for registration and the attempted Sales step; later milestones could not be reached. | See screenshot filenames above. |

## Summary and blockers

The full acceptance flow cannot be marked complete. Signup failed because the case-insensitive role lookup matched two role rows (`User` and `USER`) and produced no account. After testing login with a separate disposable User, the Sales page and form loaded, but the save failed because `sales.stamp` is absent from the isolated schema. The registration defect is reported in #341; the shared stamp-column failures are recorded in #337. No test account or attempted sale remains.

Keep #168 open and blocked until the role lookup/data issue and schema blocker are fixed. Then rerun registration, approval, rights assignment, login, sale line, payment, and report steps as one journey; capture screenshots for each completed milestone and update the test sheet after review and merge.
