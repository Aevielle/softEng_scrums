# S3-TST-03: Job History Test Cases

## Setup

Run manual cases only against an isolated test database. Use an employee with at least two active history rows on distinct dates and active job/department choices. Use an account with View Job History, Add, Edit, and Delete Job History rights; verify a User without View Job History is denied by the server. Do not use production salary or birth-date data.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/jobhistory.test.jsx
```

**Result key:** Pass | Fail | Not run (manual case not executed)

## Run summary

| Test group | Result |
|---|---|
| Job-history helper tests | **Pass** — 1 suite, 10 tests |
| Manual UI, API, and test-database cases | **Not run** — the configured test database URL is not loopback; no test accounts or data were changed. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| JH-01 | Open an employee's Job History as an authorized Admin and User. | Rows are newest effective date first; Admin sees status tabs/Status/Stamp, while a User sees only active rows and no Admin metadata. | A row is missing, order is wrong, or deleted rows/metadata leak to User. | Not run |
| JH-02 | Add a valid history row with a new effective date, active job/department, and positive salary. | Save returns the new row with numeric salary and CREATED stamp; it appears in newest-first order. | Row is not saved, salary changes unexpectedly, or stamp is missing/wrong. | Not run |
| JH-03 | Try adding a row with an impossible date, missing job/department, zero/negative salary, excessive precision, and a salary over the allowed maximum. | Invalid inputs are rejected with a field-specific error and no row is created. | An invalid row is saved or the error is not actionable. | Not run |
| JH-04 | Add a second active history row for the same employee and effective date. | Request is refused with 409 DUPLICATE_DATE; the existing row is unchanged. | A second active row is created or the error is not a conflict. | Not run |
| JH-05 | Edit a row's effective date, job, department, and salary; then edit the date to one already used by another active row. | Valid edit succeeds with EDITED stamp; duplicate-date edit is refused and existing data remains unchanged. | Changes are not saved, duplicate date is accepted, or unrelated rows change. | Not run |
| JH-06 | Delete the newest active row and inspect the current marker. | Row becomes Inactive with a DELETED stamp; it is no longer current and the next-latest active row becomes current. | Row is hard-deleted or the current marker points to the deleted row. | Not run |
| JH-07 | With active rows on different effective dates (including a future-dated row, if supported by the test fixture), compare the Job History current marker with the employee profile's current job. | The current row and profile agree with the database current-job rule; deleted rows are never current. | The dialog and profile disagree, or a deleted row is marked current. | Not run |
| JH-08 | Call list/add/edit/delete endpoints without View Job History, then repeat with the required rights. | Server returns 403 without View Job History; with rights, each action is allowed. UI hiding alone is not considered authorization. | An endpoint returns history or mutates a row without the required server-side rights. | Not run |

## Automated coverage

`web/src/test/unit/api/hr/jobhistory.test.jsx` covers effective-date validation and ordering, duplicate current dates, salary bounds/precision, salary omission when not authorized, and current-row selection excluding deleted rows. The manual cases additionally exercise database writes, uniqueness constraints, API authorization, and agreement between the dialog and profile; they are not represented as executed here.

## Bugs

No bugs are recorded by this test plan. Add one GitHub bug Issue per failure after running a manual case; do not close a bug until its fix has been retested.
