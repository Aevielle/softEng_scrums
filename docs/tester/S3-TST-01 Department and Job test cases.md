# S3-TST-01: Department and Job Test Cases

## Setup

Run manual cases only against an isolated test database. Use an Admin or Superadmin and a standard User; create disposable department and job rows, plus active job-history rows that reference them. Remove disposable data after testing. Do not run these cases against production.

The helper tests run without a database:

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/departments-jobs.test.jsx
```

**Result key:** Pass | Fail | Not run (manual case not executed)

## Run summary

| Test group | Result |
|---|---|
| Department/job helper tests | **Pass** — 1 suite, 8 tests |
| Manual UI, API, and test-database cases | **Not run** — the configured test database URL is not loopback; no test accounts or data were changed. |

## Department cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| DEP-01 | As an Admin, open Human Resources > Departments and search by code, name, mixed case, and surrounding spaces. | Matching rows only; blank search shows all rows. Admin sees Active, Inactive, and All tabs, Status, and Stamp. | Search misses a match, returns unrelated rows, or Admin metadata/tabs are missing. | Not run |
| DEP-02 | As a User, open Departments; search for an active department and then for a soft-deleted department. | Only active rows are returned; Status, Stamp, and status tabs are absent. | A deleted row or Admin-only metadata is shown. | Not run |
| DEP-03 | With Add Department permission, save a valid department name. Inspect the response and list. | Save succeeds; server assigns an unused code, sets Active, and writes a CREATED stamp. | Save fails, reuses a code, or trusts client-supplied code/status/stamp. | Not run |
| DEP-04 | Submit a blank name, then a name longer than the supported limit. | Each invalid value is rejected with a field error; no row is created. | Invalid value is saved or no actionable error is shown. | Not run |
| DEP-05 | Edit an active department name; then try editing a deleted department directly through its API route. | Active edit succeeds with an EDITED stamp; deleted row returns 409 DELETED and remains unchanged. | Either edit changes the wrong row, deleted row changes, or stamp is incorrect. | Not run |
| DEP-06 | As an Admin with Delete Department permission, delete an unused active department. | Row remains in storage as Inactive, receives a DELETED stamp, and is shaded in the Admin list. | Row is hard-deleted, remains Active, or is not shown as Inactive. | Not run |
| DEP-07 | Try deleting a department referenced by an active job-history row. | Request is refused with 409 IN_USE; department remains Active. | Delete succeeds or the row becomes Inactive. | Not run |
| DEP-08 | Restore an Inactive department as Admin, then attempt restore as a User and restore an already-active row. | Admin restore succeeds with an EDITED stamp; User is refused with 403; already-active row returns 409. | User restores the row, wrong state changes, or stamp is incorrect. | Not run |

## Job cases

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| JOB-01 | As an Admin, open Jobs and search by code, description, mixed case, and surrounding spaces. | Matching rows only; blank search shows all rows. Admin sees Active, Inactive, and All tabs, Status, and Stamp. | Search or Admin-only status details do not match the requirements. | Not run |
| JOB-02 | As a User, open Jobs; search for an active job and a soft-deleted job. | Only active jobs are returned; Status, Stamp, and status tabs are absent. | Deleted job or Admin-only metadata is shown. | Not run |
| JOB-03 | With Add Job permission, save a valid description. Inspect the response and list. | Save succeeds; server assigns an unused job code, sets Active, and writes a CREATED stamp. | Save fails, reuses a code, or trusts client-supplied code/status/stamp. | Not run |
| JOB-04 | Submit a blank description, then one longer than the supported limit. | Each invalid value is rejected with a field error; no row is created. | Invalid value is saved or no actionable error is shown. | Not run |
| JOB-05 | Edit an active job description; then try editing a deleted job directly through its API route. | Active edit succeeds with an EDITED stamp; deleted row returns 409 DELETED and remains unchanged. | Deleted row changes or stamp is incorrect. | Not run |
| JOB-06 | As an Admin with Delete Job permission, delete an unused active job. | Row remains in storage as Inactive, receives a DELETED stamp, and is shaded in the Admin list. | Row is hard-deleted or remains Active. | Not run |
| JOB-07 | Try deleting a job referenced by an active job-history row. | Request is refused with 409 IN_USE; job remains Active. | Delete succeeds or the row becomes Inactive. | Not run |
| JOB-08 | Restore an Inactive job as Admin, then attempt restore as a User and restore an already-active row. | Admin restore succeeds with an EDITED stamp; User is refused with 403; already-active row returns 409. | User restores the row, wrong state changes, or stamp is incorrect. | Not run |

## Automated coverage

`web/src/test/unit/api/hr/departments-jobs.test.jsx` covers department/job code allocation, input validation, status filtering, and search behavior, including the User-shaped rows that omit Status and Stamp. The manual cases above additionally cover database writes, per-right server authorization, and the database child-delete guard; these require an isolated test database and are not represented as executed here.

## Bugs

No bugs are recorded by this test plan. Add one GitHub bug Issue per failure after running a manual case; do not close a bug until its fix has been retested.
