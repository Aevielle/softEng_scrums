# S4-TST-02: Payment and Balance Test Cases

## Latest refresh — 2026-12-06 (isolated and read-only backend runs)

**Branch:** `test/s4-tst-02-live-verification`, based on latest `main` (`bbbbbda`).
**Environment:** The isolated project in ignored `web/.env.test-database` was used for browser/API tests and temporary fixtures. `.env.test` points to a different project and was used only for SELECT-only checks; no sign-in, writes, or deletes were performed there. No application code or environment files were changed, and Docker was not used.

| Case | Result |
|---|---|
| PB-01 — add a valid payment | **Fail** — POST for active sale `TR000004` returned HTTP 500 because `payment.stamp` is missing on the fresh migrated database; no receipt was written. Reported under #337. |
| PB-02 — payment for missing sale | **Pass** — POST for `ZZT99999` returned HTTP 404 `NOT_FOUND`; no write occurred. |
| PB-03 — overpayment and duplicate OR number | **Not run live** — payment writes fail on the missing `payment.stamp` column. |
| PB-04 — sale total, active payments, and balance | **Pass for existing view data** — `TR000004`: total 5700.04, paid 3700.40, balance 1999.64; the active payment rows summed to 3700.40. |
| PB-05 — fully paid sale balance | **Pass for existing view data** — `TR000001`: total and paid 3284.70, balance 0.00. |
| PB-06 — customer balance | **Pass for existing view data** — `C0004` totals matched the sum of its sale rows (total 7093.04, paid 5093.40, balance 1999.64). Read-only checks on `.env.test` also reconciled all 91 customer rows. |
| PB-07 — deleted sales and payments excluded | **Pass on isolated fixtures** — a temporary soft-deleted payment did not change the sale balance, and a temporary soft-deleted sale disappeared from the balance view; both fixtures were cleaned up. On `.env.test`, its one deleted sale was excluded, but no deleted payments existed to inspect. |
| PB-08 — invalid payment inputs | **Helper tests pass; live API not run** — see automated coverage below. |
| PB-09 — role rights and server-side refusal | **Not run live** — `/sales` fails before rendering; real seeded Admin/Superadmin login also needs an unconfigured email sender. |

The app's `/sales` page returns HTTP 500 because `sales.stamp` is missing from the fresh database created by migrations 001–021. GET and valid-payment POST `/api/sales/TR000004/payments` also return HTTP 500 because `payment.stamp` is missing. These are the same migration/schema gap reported in #337 after the HR page failed on `employee.stamp`. The actual seeded Admin/Superadmin login returned HTTP 502 because `GMAIL_USER` is not configured; the isolated browser checks used the built-in demo Superadmin instead.

The `.env.test` SELECT-only reconciliation checked 125 active sale rows and 91 customer rows: sale arithmetic, active payment sums, customer aggregation, a fully paid zero balance, and exclusion of its single deleted sale all passed. It contained no deleted payment rows, so that case was not measurable there. No original-project writes were made.

The S4-DEV-03 payment and S4-DEV-06 balance dependencies are merged. The write and UI acceptance criteria remain incomplete because the clean migration set is missing columns expected by the app. Keep #166 open; do not close it until the schema is fixed and PB-01, PB-03, PB-08, and PB-09 are retested.

Exact helper-test command, from `web/`:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SUPABASE_ANON_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand --silent `
  src/test/unit/api/payments/payments.helpers.test.jsx `
  src/test/unit/api/sales/sales.helpers.test.jsx
```

**Result:** 2 suites passed, 25 tests passed. These tests cover payment input validation, OR-number generation, payment status filtering, and centavo conversion; they do not prove persistence or live authorization.

## Previous run — 2026-12-04

## Setup

Run manual cases only against an isolated test database with at least two active sales for one customer, multiple payments, a fully paid sale, and soft-deleted sale/payment records. Use an account with the Sales module; do not write to production or seed the configured remote Supabase project.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/payments/payments.helpers.test.jsx
```

**Result key:** Pass | Fail | Not run (manual case not executed)

## Run summary

| Test group | Result |
|---|---|
| Payment helper tests | **Pass** — 1 suite, 13 tests |
| Manual UI, API, and test-database cases | **Not run** — the configured test database URL is not loopback; no accounts or data were changed. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| PB-01 | Open Payments for an active sale with a remaining balance and add a valid payment with a new OR number and date. | Payment is saved once and the returned Paid and Balance match the sale's payment records. | Payment is not saved, duplicated, or the summary is stale. | Not run |
| PB-02 | Submit a payment for a transaction number that does not exist. | API refuses the payment with not-found; no payment is written. | A payment is created for a missing sale or a misleading success is shown. | Not run |
| PB-03 | Add a payment greater than the remaining balance and another payment using an already-used OR number. | Both are rejected as conflicts/invalid data and existing records remain unchanged. | An overpayment or duplicate OR number is accepted. | Not run |
| PB-04 | Compare a sale's displayed total, all active payments, and balance against `v_sale_payment_balances`. | Balance equals sale total minus active payments, rounded to two decimals. | The displayed values disagree with the view or arithmetic. | Not run |
| PB-05 | Fully pay an active sale using one or more valid payments. | Remaining balance is exactly 0.00 and the sale is not reported as overpaid due to floating-point rounding. | Balance is nonzero or negative after exact payment. | Not run |
| PB-06 | Inspect a customer with payments across multiple sales and compare to `v_customer_payment_balances`. | Customer totals equal the sum of its active sale totals, active payments, and per-sale balances. | A sale/payment is omitted or customer totals do not reconcile. | Not run |
| PB-07 | Soft-delete a payment, refresh the sale/customer summaries, then inspect a soft-deleted sale. | Deleted payment no longer contributes; deleted sale is excluded from active balance views. | Deleted records remain in totals or the deleted sale is included as active. | Not run |
| PB-08 | Try a missing/long OR number, invalid calendar date, zero/negative amount, malformed amount, and more than two decimal places. | Form/API validation refuses invalid values with field-specific errors and no writes. | Invalid payment data reaches the database. | Not run |
| PB-09 | Open payment history as Admin and User, then try adding a payment without the required Add Sale right. | Authorized users see only permitted fields; server refuses writes without the right, independent of UI visibility. | Unauthorized data is returned or an unauthorized payment is created. | Not run |

## Automated coverage

`web/src/test/unit/api/payments/payments.helpers.test.jsx` covers payment field/date/amount validation, OR-number generation, status filtering, and centavo conversion. The manual cases additionally exercise database constraints, payment writes, authorization, and the sale/customer balance views; they are not represented as executed here.

## Bugs

No bugs are recorded by this test plan. Add one GitHub bug Issue per failure after running a manual case; do not close a bug until its fix has been retested.
