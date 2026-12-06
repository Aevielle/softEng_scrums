# S3-TST-03: Job History Test Cases

## Setup

Run manual cases only against an isolated test database. Use an employee with at least two active history rows on distinct dates and active job/department choices. Use an account with View Job History, Add, Edit, and Delete Job History rights; verify a User without View Job History is denied by the server. Do not use production salary or birth-date data.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/jobhistory.test.jsx
```

**Run date:** 2026-12-06
**Result key:** Pass (automated fixture) | Fail | Not run (manual/live case not executed)

## Run summary

| Test group | Result |
|---|---|
| Job-history helper, service, and mocked permission tests | **Pass** — 3 suites, 81 tests |
| Live UI/API and test-database cases | **Not run** — no isolated test database or disposable accounts were used; no remote data was changed. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| JH-01 | Open an employee's Job History as an authorized Admin and User. | Rows are newest effective date first; Admin sees status tabs/Status/Stamp, while a User sees only active rows and no Admin metadata. | A row is missing, order is wrong, or deleted rows/metadata leak to User. | Not run (live UI/account check) |
| JH-02 | Add a valid history row with a new effective date, active job/department, and positive salary. | Service fixture confirms insert payload, numeric salary, server-generated CREATED stamp/state, and returned salary formatting. | Row is not saved, salary changes unexpectedly, or stamp is missing/wrong. | Pass (mocked service); live DB/UI not run |
| JH-03 | Try adding a row with an impossible date, missing job/department, zero/negative salary, excessive precision, and a salary over the allowed maximum. | Shared validator rejects invalid dates/required values and invalid salary formats, bounds, and precision. | An invalid value passes validation or the error is not actionable. | Pass (helper validation); live DB/API not run |
| JH-04 | Add a second active history row for the same employee and effective date. | Service tests confirm pre-insert 409 DUPLICATE_DATE and map a concurrent unique-index violation to the same conflict. | A second active row is accepted or the conflict is misreported. | Pass (mocked service); database constraint not run |
| JH-05 | Edit a row's effective date, job, department, and salary; then edit the date to one already used by another active row. | Service fixture confirms a valid effective-date/salary update with EDITED stamp and rejects a duplicate date before update. | Changes are not saved, duplicate date is accepted, or unrelated rows change. | Pass (mocked service); live DB/UI not run |
| JH-06 | Delete the newest active row and inspect the current marker. | Service fixture confirms soft deletion, Inactive status, DELETED stamp, and that the next newest active row is selected as current. | Row is hard-deleted or the current marker points to the deleted row. | Pass (mocked service/helper); live DB/UI not run |
| JH-07 | With active rows on different effective dates (including a future-dated row, if supported by the test fixture), compare the Job History current marker with the employee profile's current job. | Fixture confirms the newest active row is current and a newer deleted row is ignored. The separate future-effective-date behavior remains tracked by #299 and was not retested here. | The dialog and profile disagree, or a deleted row is marked current. | Pass (fixture, excluding future date); #299 remains open |
| JH-08 | Call list/add/edit/delete endpoints without View Job History, then repeat with the required rights. | Mocked authorization tests confirm the history view/write/delete gates refuse missing rights; actual route/database requests remain unrun. | An endpoint returns history or mutates a row without the required server-side rights. | Pass (mocked gates); live route check not run |

## Automated coverage

`web/src/test/unit/api/hr/jobhistory.test.jsx` covers date/salary validation, ordering, and current-row selection. `web/src/test/unit/api/hr/jobhistory.service.test.jsx` adds service-level fixtures for add/edit/delete, duplicate handling, generated stamps, salary persistence/formatting, and current-row selection. The existing `web/src/test/unit/api/hr/hr-per-right-permissions.test.jsx` covers mocked server authorization gates. These tests do not connect to a database or render the UI.

Run from `web/` with local placeholder settings:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/jobhistory.test.jsx src/test/unit/api/hr/jobhistory.service.test.jsx src/test/unit/api/hr/hr-per-right-permissions.test.jsx
```

Result: **Pass** — 3 suites, 81 tests.

## Bugs

No new failure was observed in the automated fixture tests. The known future-effective-date defect remains reported as #299; it was not re-tested or closed by this task. Create a separate bug Issue for any newly reproduced failure in live/manual testing.
