# S4-TST-02: Payment and Balance Test Cases

## Latest refresh — 2026-12-06

**Branch:** `test/s4-tst-02-payment-balance-refresh`, based on latest `main` (`d180528`).
**Environment:** Local-only placeholder Supabase settings. No configured remote test database was accessed.

| Test group | Result |
|---|---|
| Payment and sales helper unit tests | **Pass** — 2 suites, 25 tests |
| PB-01 through PB-09 live UI/API/database cases | **Blocked / not run** — no local Supabase service or seeded accounts; `.env.test` points to a non-loopback target |
| Product bugs found in executed tests | **None** — all executed tests passed; the live acceptance cases remain unverified |

The S4-DEV-03 payment and S4-DEV-06 balance dependencies are merged. The remaining blocker is an isolated test database and seeded account; the remote `.env.test` target was not used because these scenarios create payments and modify test records. No bug issues were created from the passing helper tests.

Exact command, from `web/`:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SUPABASE_ANON_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand --silent `
  src/test/unit/api/payments/payments.helpers.test.jsx `
  src/test/unit/api/sales/sales.helpers.test.jsx
```

These helper tests cover payment input validation, OR-number generation, payment status filtering, and centavo conversion. They do not prove payment persistence or the sale/customer balance views; PB-01 through PB-09 remain unverified.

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
