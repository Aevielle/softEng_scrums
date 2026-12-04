# S3-TST-02: Employee Test Cases

## Setup

Run manual cases only against an isolated test database. Use an Admin or Superadmin and a standard User; create disposable employees, including one employee referenced by an active sale and one with a separation date. Keep `sepdate` (employment separation) distinct from record `status` (Active/Inactive). Do not run these cases against production.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/employees.test.jsx
```

**Result key:** Pass | Fail | Not run (manual case not executed)

## Run summary

| Test group | Result |
|---|---|
| Employee helper tests | **Pass** — 1 suite, 7 tests |
| Manual UI, API, and test-database cases | **Not run** — the configured test database URL is not loopback; no test accounts or data were changed. |

## Cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| EMP-01 | As an Admin, open Employees and search by employee number, last/first name, both full-name orders, and a date; try Active, Inactive, and All. | Search is trimmed and case-insensitive; status tabs return only their matching rows; Status and Stamp appear for Admin. | A supported search misses the record, a tab mixes statuses, or Admin metadata is absent. | Not run |
| EMP-02 | As a User, search for active and deleted employees and open an active profile. | Only active employees are listed; Status and Stamp are not returned; a deleted employee/profile is not disclosed. | A deleted employee or Admin-only metadata is returned. | Not run |
| EMP-03 | With Add Employee permission, add a valid employee, then try blank required fields, invalid gender/date, and a separation date before hire date. | Valid save assigns the next employee number and CREATED stamp; invalid inputs are rejected without writes; sepdate earlier than hiredate is rejected. | Invalid data is saved or the number/stamp is client-controlled. | Not run |
| EMP-04 | Edit an active employee's name and dates; clear an existing separation date and save. | Edit succeeds with EDITED stamp; clearing the optional separation date stores null and does not change record status. | Edit is not saved, blank optional date is rejected, or status changes unexpectedly. | Not run |
| EMP-05 | Delete an employee referenced by an active sale, then delete an employee with no active sales. | First request is refused with 409 HAS_CHILDREN and row remains Active; second soft-deletes the row and writes a DELETED stamp. | Referenced employee is deleted, or deletion hard-removes a row. | Not run |
| EMP-06 | Restore an Inactive employee as Admin; attempt restore as a User and restore an already-active row. | Admin restores with EDITED stamp; User receives 403; already-active row returns 409. | User restores the row or wrong state/stamp is returned. | Not run |
| EMP-07 | Using the E-004 fixture (deleted record with a separation date), inspect Inactive and All as Admin, then restore and inspect again. | Before restore, E-004 is Inactive and its separation date is still shown; after restore, status becomes Active and the same separation date remains. | The deletion state is confused with employment separation or the date is lost. | Not run |
| EMP-08 | Submit an edit/delete request without its corresponding employee right, then repeat with the right. | Unauthorized request is refused by the server; authorized request proceeds, independent of hidden/visible UI controls. | Server accepts a request solely because the UI hid or showed a button. | Not run |

## Automated coverage

`web/src/test/unit/api/hr/employees.test.jsx` covers employee search, status filtering, employee-number allocation, date validation, optional separation dates, and date-order constraints. Database-backed list, writes, delete/restore, related-sales protection, and the E-004 lifecycle remain manual cases and are not represented as executed here.

## Bugs

No bugs are recorded by this test plan. Add one GitHub bug Issue per failure after running a manual case; do not close a bug until its fix has been retested.
