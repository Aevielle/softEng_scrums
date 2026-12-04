# S4-TST-01: Sales Transaction and Price-as-of-Date Test Cases

## Setup

Run manual cases only against an isolated test database with demo customers, employees, products, and price history. Use an account with the Sales and Sale Details rights; repeat visibility checks with an Admin and a User. Do not write to production or seed the configured remote Supabase project.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/sales/sales.helpers.test.jsx
```

**Result key:** Pass | Fail | Not run (manual case not executed)

## Run summary

| Test group | Result |
|---|---|
| Sales and sales-detail helper tests | **Pass** — 1 suite, 12 tests |
| Manual UI, API, and test-database cases | **Not run** — the configured test database URL is not loopback; no accounts or data were changed. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| ST-01 | Open the Sales list as Admin and User. | Both see the expected sale fields; Admin sees status tabs, Status, and Stamp; User receives only active sales without Admin metadata. | A sale or field is missing, or inactive records/metadata are exposed to User. | Not run |
| ST-02 | Search by transaction number, sales date, customer, salesperson, total, paid amount, and balance; vary letter case and surrounding spaces. | Each matching row is found; blank search shows all rows; no-match search shows the empty state. | Search is case-sensitive, ignores a visible field, or returns unrelated rows. | Not run |
| ST-03 | Use Active, Inactive, and All tabs as Admin; repeat with a User account. | Admin tabs/counts match the data; User sees only active rows and cannot reveal inactive rows by filtering. | Counts or rows are wrong, or User can reveal inactive sales. | Not run |
| ST-04 | Open New Sale and inspect transaction number, date, and customer/salesperson selectors. | Next transaction number is displayed and locked; selectors show valid choices; no free-text customer or employee can be entered. | Number is editable/duplicated or invalid entity text can be submitted. | Not run |
| ST-05 | Save a sale with a valid date and selected customer and salesperson; edit its date and assignments. | Sale is created/updated, its server-assigned number remains stable on edit, and the list refreshes the saved row. | Invalid or stale values are saved, or edit creates a duplicate sale. | Not run |
| ST-06 | Submit missing customer/employee/date and an impossible calendar date. | Each invalid submission is rejected with a field-specific message and no database change. | Invalid sale is saved or the error is not actionable. | Not run |
| ST-07 | Open Sale Details and add a product with a price effective on the sale date. | The line shows the product, quantity, historical unit price, and quantity-times-price line total; the sale total updates. | Browser-supplied price is trusted, amount is incorrect, or total does not update. | Not run |
| ST-08 | Try an empty product, zero/negative/fractional quantity, and quantity above the limit. | Invalid quantity/product is refused and no line is written. | An invalid line is saved or the API accepts a value rejected by the form. | Not run |
| ST-09 | Edit quantity and product on an existing line; try changing it to a product already on the sale. | Valid edit recalculates line and sale totals; duplicate product is refused without changing the existing row. | Total remains stale, duplicate is created, or data is lost on refusal. | Not run |
| ST-10 | Delete an active line, inspect totals and Admin status tabs, then restore it as Admin. | Deleted line no longer contributes to the total; Admin can see it as Inactive and restore it; restored line contributes again. | Row is hard-deleted, remains in totals while inactive, or User can restore it. | Not run |
| ST-11 | Use quantity and unit-price examples with fractions of a cent where multiplication requires rounding. | Each line total is rounded to two decimal places and the sale total equals the sum of active line totals. | Line and sale totals differ or rounding is inconsistent. | Not run |
| ST-12 | Create a sale dated before a later product price change, add/inspect its line before and after the newer price becomes effective. | The existing sale continues to use the latest non-deleted price on or before its sales date; a sale dated after the change uses the newer price. | An old sale is repriced using today's price, or a future-effective price is used early. | Not run |

## Automated coverage

`web/src/test/unit/api/sales/sales.helpers.test.jsx` covers transaction-number generation, sale validation, sales search/status behavior, line quantity validation, centavo rounding, product labels, and selection of the latest non-deleted price effective on or before the sales date. The manual cases additionally exercise database-backed writes, API authorization, and view totals; they are not represented as executed here.

## Bugs

No bugs are recorded by this test plan. Add one GitHub bug Issue per failure after running a manual case; do not close a bug until its fix has been retested.
