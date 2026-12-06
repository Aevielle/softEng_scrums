# S4-TST-03: Report Test Cases

## Live verification — 2026-12-07

**Branch:** `test/s4-tst-03-live-verification`, based on `origin/main` (`bbbbbda`).
**Environment:** Isolated `web/.env.test-database` backend, demo data, and disposable `User` accounts. `.env.test` was not used. No application or environment files were changed.

| Acceptance area | Result |
|---|---|
| Seven reports show correct demo data | **Fail / blocked** — six reports loaded; Product Master List returned HTTP 500 because `pricehist.stamp` is missing. Reported under bug #337. |
| Date range and Top N | **Pass** — Top Sales, Top Products, and Top Customers each returned five rows for 2011-04-10 through 2011-04-15; Top N=1 returned one row. |
| Per-report rights and server enforcement | **Pass** — a disposable User with only Top Customers saw only that tab; its API returned 200 and all six other report APIs returned 403. The account was removed after testing. |
| Print and Save as PDF | **Pass (headless browser)** — Print invoked the browser print flow and set the printed timestamp; print media hid the action controls. Save as PDF invoked print, suggested `Top Customers by Sales - 2026-12-07`, and showed the destination instruction. Chromium generated a valid PDF with ten report rows. The native OS print dialog was not tested. |
| Reconciled totals | **Pass** — with all dates and Top N=1000, Top Customers, Top Products, and Top Sales each reconciled to **$688,935.47**. |
| Report failures tracked | **Pass** — Product Master List schema failure is added to existing bug #337. |

Screenshots and the generated PDF are saved in the session artifacts. The report issue remains incomplete because Product Master List fails on the isolated migration-created schema; keep it blocked pending the shared schema fix and retest.

## Previous fixture refresh — 2026-12-07

**Branch:** `test/s4-tst-03-report-verification-refresh`, based on latest `main` (`acf67d7`).
**Environment:** Local placeholder Supabase settings only. No configured remote database was accessed.

| Test group | Result |
|---|---|
| Report service and API route fixture tests | **Pass** — 2 suites, 18 tests after correcting stale currency assertions |
| Seven-report data, range/Top N, per-report rights, and total reconciliation | **Pass (fixtures)** — 350.01 reconciles across Top Customers, Top Products, and Top Sales |
| Demo-data, live account/menu, native Print, and Save as PDF cases | **Blocked / not run** — no local Supabase service or seeded accounts; `.env.test` is non-loopback |

The first run had 1 failing assertion and 17 passing tests: the report fixture expected `₱` while the shared Sales/Reports formatter returns USD (`$`). `lib/sales/filter.ts` explicitly defines USD formatting; the test expectations were stale, not a product behavior defect. I updated those expectations and reran the suite: **18 tests passed**. No product bug Issue was created for this test-only mismatch.

The passing fixtures exercise all seven report outputs, report-specific server rights, the additional View Job History requirement, inclusive date bounds, Top N, and the shared $350.01 aggregate across the three ranking reports. They do not prove the live demo database values. The referenced guide section 3.7 was not present in the repository, so the exact guide/demo-data comparison remains unverified.

Exact command, from `web/`:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SUPABASE_ANON_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand --silent src/test/unit/api/reports
```

The report page, actual demo data, live user-right checks, and browser Print / Save as PDF remain unverified. `127.0.0.1:54321` is unavailable; the configured non-loopback `.env.test` project was not used.

## Previous run — 2026-12-06

## Status and test environment

The Reports page, API route, and report service are present on `main`. The report service and API authorization have been tested with isolated mocked database fixtures. Live demo-data/UI checks, account-based permission checks, and browser Print / Save as PDF checks remain **Not run**: `.env.test` targets a non-loopback Supabase project, and this run did not use or modify that project.

Do not seed the configured remote Supabase project or use real employee salary/birth-date data. Live checks require an isolated database and disposable accounts. For Employee Job History, verify the server refuses access without View Job History and omits salary without View Salary.

**Run date:** 2026-12-06
**Result key:** Pass (automated fixture) | Fail | Not run (manual/live case not executed)

## Run summary

| Test group | Result |
|---|---|
| Report service and API route tests | **Pass** — 2 suites, 18 tests; isolated fixtures, no database writes. |
| Live demo-data, account/menu, browser UI, Print, and Save as PDF checks | **Not run** — require an isolated test database and disposable accounts/browser session. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| RP-01 | Open Top Customers with the demo data and compare each row/rank and amount with its source sales. | Fixture test confirms customer ranking, inclusive date filters, Top N, and amounts; live demo-data comparison remains needed. | A customer, rank, or amount is missing or incorrect. | Pass (fixture); live demo check not run |
| RP-02 | Open Top Products with the demo data and compare each row/rank and amount with its source sale lines. | Fixture test confirms product ranking, inclusive date filters, Top N, and amounts; live demo-data comparison remains needed. | A product, rank, quantity, or amount is missing or incorrect. | Pass (fixture); live demo check not run |
| RP-03 | Open All Employees and compare the employee rows with the approved employee fixture. | Fixture test confirms active and separated employees are represented and deleted records are excluded. | Employees are omitted, duplicated, or unauthorized personal fields are exposed. | Pass (fixture); live UI check not run |
| RP-04 | Open Top Sales and compare each ranked sale and total with the Sales module. | Fixture test confirms descending sales ranking, date filtering, Top N and displayed totals. | Sale ranking or displayed amount is inconsistent with Sales. | Pass (fixture); live module comparison not run |
| RP-05 | Open Product Master List and compare products, status, and displayed fields with the product fixture. | Fixture test confirms current-price mapping, empty values, and deleted-product exclusion. | Product data is incomplete, incorrect, or includes unauthorized records. | Pass (fixture); live UI check not run |
| RP-06 | Open Active Employees and compare the result with active employee records. | Fixture test confirms separated and deleted employees are excluded. | An inactive employee appears or an active employee is omitted. | Pass (fixture); live UI check not run |
| RP-07 | Open Employee Job History with and without View Job History and compare authorized rows with the test fixture. | Fixture tests confirm the View Job History gate, newest-first order, deleted-row exclusion, and salary omission unless both required rights are present. | Unauthorized report data is returned or history values are incorrect. | Pass (fixture); live account check not run |
| RP-08 | For reports with a date-range control, select a range with known boundary records and compare before/within/after rows. | Fixture tests confirm inclusive lower/upper bounds and reject impossible or reversed dates server-side. | Out-of-range rows appear or in-range rows are omitted. | Pass (fixture); browser control not run |
| RP-09 | For Top N reports, compare N=1 and a larger N with the same filtered dataset. | Fixture tests confirm Top N limiting and reject values above the supported maximum. | N is ignored, the result count is wrong, or ranking changes unexpectedly. | Pass (fixture); browser control not run |
| RP-10 | Attempt to open every report as a User without its required report right, both through the UI and by direct request to its server route. | Service tests refuse each report without its specific right and require View Job History; API tests confirm 401/403 module denial before report data is read. Live account checks remain needed. | Hiding a link is the only protection or unauthorized data is returned. | Pass (automated gates); live UI/account check not run |
| RP-11 | Print a report and use Save as PDF with the selected date range/Top N. | The page provides Print and Save as PDF actions and print-specific CSS; browser print dialog/PDF appearance still needs manual verification. | Output is blank, clipped, stale, or includes unrelated controls/data. | Not run (browser print/PDF) |
| RP-12 | Compare overlapping totals across the seven reports and the Sales module using the guide's "Try it" steps. | Fixture tests reconcile Top Customers, Top Products, and Top Sales to the same 350.01 sales total for the selected range. Live demo-data reconciliation remains needed. | Comparable totals disagree or use inconsistent filters/calculations. | Pass (fixture); live demo reconciliation not run |

## Automated coverage and commands

Added `web/src/test/unit/api/reports/reports.service.test.jsx` and `reports.route.test.jsx`. They exercise all seven report service outputs using isolated fixtures, report-specific rights, salary masking, date-range and Top N validation/filtering, aggregate reconciliation, and the API route's module-level 401/403 gate and no-store response.

From `web/`, with local placeholder settings so no configured remote database is contacted:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/reports
```

Result: **Pass** — 2 suites, 18 tests.

These are mocked service/route tests, not a substitute for checking the rendered page, actual demo database values, or native browser Print / Save as PDF. No browser screenshots were captured.

## Bugs

No defect was observed in the automated fixture tests. No bug Issue was created from unrun live/browser cases; create one issue per reproducible failure if those checks find any.
