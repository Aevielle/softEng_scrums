# S4-TST-03: Report Test Cases

## Status and blocker

This task is blocked pending S4-DEV-04 and S4-DEV-05. The current `main` snapshot has no Reports page, report API routes, or report query/service module to exercise. No report UI, database, or browser tests were run. The report names below are taken from the Sprint 4 module plan; run the expected checks against the approved demo data and the report guide when the features are merged.

Do not seed the configured remote Supabase project or use real employee salary/birth-date data. For Employee Job History, use a test account that has the View Job History right and verify that the server refuses access without it.

**Result key:** Pass | Fail | Not run (feature not available)

## Run summary

| Test group | Result |
|---|---|
| Automated report tests | **Not run** — the report implementation and testable routes are not present on `main`. |
| Report UI, demo-data, rights, print, and PDF cases | **Not run** — blocked pending S4-DEV-04 and S4-DEV-05. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| RP-01 | Open Top Customers with the demo data and compare each row/rank and amount with its source sales. | Customers are ranked and amounts match the source transactions and selected filters. | A customer, rank, or amount is missing or incorrect. | Not run |
| RP-02 | Open Top Products with the demo data and compare each row/rank and amount with its source sale lines. | Products are ranked and quantities/amounts match the source lines and selected filters. | A product, rank, quantity, or amount is missing or incorrect. | Not run |
| RP-03 | Open All Employees and compare the employee rows with the approved employee fixture. | The report includes the expected employees and fields, with no unrelated records. | Employees are omitted, duplicated, or unauthorized personal fields are exposed. | Not run |
| RP-04 | Open Top Sales and compare each ranked sale and total with the Sales module. | Sales are ranked consistently and each reported total matches the underlying sale. | Sale ranking or displayed amount is inconsistent with Sales. | Not run |
| RP-05 | Open Product Master List and compare products, status, and displayed fields with the product fixture. | The expected product records and values are displayed without duplicates. | Product data is incomplete, incorrect, or includes unauthorized records. | Not run |
| RP-06 | Open Active Employees and compare the result with active employee records. | Only active employees appear and the displayed fields match source records. | An inactive employee appears or an active employee is omitted. | Not run |
| RP-07 | Open Employee Job History with and without View Job History and compare authorized rows with the test fixture. | Authorized account sees correct history; account without the right is refused by the server, and salary/birth-date data is not leaked. | Unauthorized report data is returned or history values are incorrect. | Not run |
| RP-08 | For reports with a date-range control, select a range with known boundary records and compare before/within/after rows. | The selected range is applied consistently, including its documented boundary behavior. | Out-of-range rows appear or in-range rows are omitted. | Not run |
| RP-09 | For Top N reports, compare N=1 and a larger N with the same filtered dataset. | Exactly the requested number of ranked rows is shown when enough data exists; smaller result sets are not padded. | N is ignored, the result count is wrong, or ranking changes unexpectedly. | Not run |
| RP-10 | Attempt to open every report as a User without its required report right, both through the UI and by direct request to its server route. | UI hides unavailable reports and the server returns 403 for a signed-in user without the right; unauthenticated requests return 401. | Hiding a link is the only protection or unauthorized data is returned. | Not run |
| RP-11 | Print a report and use Save as PDF with the selected date range/Top N. | Printed/PDF output includes the intended report data and filters, is readable, and has no clipped or unrelated UI content. | Output is blank, clipped, stale, or includes unrelated controls/data. | Not run |
| RP-12 | Compare overlapping totals across the seven reports and the Sales module using the guide's "Try it" steps. | The same underlying sales reconcile across reports using the documented filters. | Comparable totals disagree or use inconsistent filters/calculations. | Not run |

## Automated coverage

No report-specific automated test is added because the report feature is not present on the current `main` snapshot. Add focused unit/API/browser coverage once S4-DEV-04 and S4-DEV-05 provide report services, routes, and screens; do not treat these blocked cases as passed.

## Bugs

No report defect is recorded: the cases are blocked before execution. After the report features are available, create a separate bug Issue for each observed failure and retest each fix.
