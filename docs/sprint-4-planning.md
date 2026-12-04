# Sprint 4 Planning Notes

Sprint 4 modules: Sales and Reports
Final presentation: December 7, 2026

## Goal
The Sales and Reports modules work: sales with line items and the right prices, payments and balance, the seven reports with Print and Save as PDF, and the audit log viewer for the Superadmin.

## Who does what
| Person | Tasks | What they cover |
|---|---|---|
| Paolo | S4-DEV-01 to 08 | Sales, line items, payments, balance, reports, audit log viewer |
| Geliz | S4-DBA-01 to 06 | Sales queries, balance view, report queries, audit log query, final database review |
| Marie | S4-UIX-01 to 05 | Wireframes, report and audit screen designs, mockups, final usability pass |
| Cheska | S4-TST-01 to 06 | Test cases, report tests, end-to-end test, full regression, final sign-off |
| Kim | S4-SM-01 to 05 | Planning, mid-sprint check, release checklist and demo script, peer evaluations, final report |

30 tasks in total, all on the GitHub board with a checklist and an assignee.

## Order we plan
1. First, Geliz's queries (S4-DBA-01 to 03) and Marie's wireframes (S4-UIX-01 to 03), because Paolo builds from them.
2. Paolo builds the sales list and line items first, then payments and balance, then the reports and the audit log viewer.
3. Cheska tests each screen as soon as it is merged. At the end she runs the end-to-end test and the full regression.
4. The last days are for testing and practice. No new features then.

## Risks
- We have very little time before December 7.
- Sales is the biggest part. It uses the customers, products, employees and prices from the other modules.
- The price on a sale must be the price on the sales date, so an old sale keeps its old price.
- The report totals must match each other.
- Salary and birth date are personal data, so the reports must follow the View Job History right.
- The confirmation email, reset password, and approval inside the app (Sir's comments) must work in the demo.

## How we track progress
The merged PRs in our Planned Tasks sheet and the GitHub board.
