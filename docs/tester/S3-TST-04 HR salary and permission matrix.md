# S3-TST-04: HR Salary Visibility and Per-Right Permission Tests

## Setup and safety

The acceptance criteria call for registered and approved Superadmin, Admin, and User accounts (including Users with and without View Job History). The configured `.env.test` target is non-loopback, and no isolated test project/account approval was available. Therefore, live account registration, approval, permission changes, and browser UI/API checks were **not run**. No accounts or database rows were changed. All Pass results below are Jest checks using mocked actors, mocked authorization lookups, or static rendering.

## Run summary

Run from the `web` directory:

```powershell
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/hr-permissions-ui.test.jsx src/test/unit/api/hr/hr-per-right-permissions.test.jsx src/test/unit/api/hr/jobhistory.service.test.jsx
.\node_modules\.bin\eslint.cmd src/test/unit/api/hr/hr-permissions-ui.test.jsx src/test/unit/api/hr/hr-per-right-permissions.test.jsx
```

| Test group | Result |
|---|---|
| HR page/menu, action-button, history/salary static rendering | **Pass** |
| Per-right server authorization and salary masking | **Pass** |
| Job History service tests | **Pass** |
| Combined Jest run | **Pass** — 3 suites, 96 tests |
| Focused ESLint run | **Pass** — both changed test files |
| Registered/approved accounts and live browser checks | **Not run** — requires an authorized isolated test project |

`Pass (mocked/static)` is not evidence that a registered account or deployed server was tested. No failures were found by the automated checks, so no bug issue was created.

## Role and right matrix

The menu results come from mocked page access and navigation rights. Button results come from static rendering of the relevant HR controls with each permission toggled; role-grant mapping is also checked in the HR page props. Server results exercise the actual authorization/service functions with mocked actors and Supabase. All results remain pending live confirmation with approved accounts.

| Role / right scenario | Menu | Buttons / salary UI | Server |
|---|---|---|---|
| Superadmin — all HR rights | Pass (mocked page/menu) | Pass (all HR action permissions mapped; controls statically rendered) | Pass (all action gates allow) |
| Admin — all HR rights | Pass (mocked page/menu) | Pass (all HR action permissions mapped; controls statically rendered) | Pass (all action gates allow) |
| User with HR module right | Pass (HR menu shown) | Pass (each granted action control shown; ungranted controls hidden) | Pass for each granted action right |
| User without HR module right | Pass (HR menu hidden) | Pass (HR actions not offered in navigation) | Pass (history authorization fails closed with 403); other live endpoints not run for this scenario |
| User — Add Department | Pass (with HR module) | Pass (button follows Add Department right) | Pass when granted; 403 when missing |
| User — Edit Department | Pass (with HR module) | Pass (button follows Edit Department right) | Pass when granted; 403 when missing |
| User — Delete Department | Pass (with HR module) | Pass (button follows Delete Department right) | Pass when granted; 403 when missing |
| User — Restore Department | Pass (with HR module) | Pass (Restore shown only with restore permission; hidden for User) | Pass (User refused with 403, including when other action rights are granted) |
| User — Add Job | Pass (with HR module) | Pass (button follows Add Job right) | Pass when granted; 403 when missing |
| User — Edit Job | Pass (with HR module) | Pass (button follows Edit Job right) | Pass when granted; 403 when missing |
| User — Delete Job | Pass (with HR module) | Pass (button follows Delete Job right) | Pass when granted; 403 when missing |
| User — Restore Job | Pass (with HR module) | Pass (Restore shown only with restore permission; hidden for User) | Pass (User refused with 403, including when other action rights are granted) |
| User — Add Employee | Pass (with HR module) | Pass (button follows Add Employee right) | Pass when granted; 403 when missing |
| User — Edit Employee | Pass (with HR module) | Pass (button follows Edit Employee right) | Pass when granted; 403 when missing |
| User — Delete Employee | Pass (with HR module) | Pass (button follows Delete Employee right) | Pass when granted; 403 when missing |
| User — Restore Employee | Pass (with HR module) | Pass (Restore shown only with restore permission; hidden for User) | Pass (User refused with 403, including when other action rights are granted) |
| User — View Job History | Pass (with HR module) | Pass (History button shown when granted; current job and timeline hidden when missing) | Pass (history reads allowed with right; history reads/writes refused with 403 when missing) |
| User — View Salary with View Job History | Pass (with HR module) | Pass (Salary column and salary values shown only with salary permission) | Pass (salary exposed only when both rights are granted) |
| User — View Salary without View Job History | Pass (with HR module) | Pass (profile history and salary remain hidden) | Pass (salary access denied; View Salary alone is insufficient) |
| User — Add Job History | Pass (with HR module) | Pass (Add History shown only with Add and Salary rights) | Pass when required rights are granted; 403 without View Job History or View Salary |
| User — Edit Job History | Pass (with HR module) | Pass (Edit button follows Edit right) | Pass when granted; 403 when missing Edit or View Job History |
| User — Delete Job History | Pass (with HR module) | Pass (Delete button follows Delete right) | Pass when granted; 403 when missing Delete or View Job History |

## Privacy checks

| ID | Scenario | Result |
|---|---|---|
| PRIV-01 | User has View Job History but not View Salary; inspect history service output and salary UI. | **Pass (mocked/static)** — salary is not selected/returned; Salary column and Add History are hidden. |
| PRIV-02 | User lacks View Job History; inspect profile and call history read/write services. | **Pass (mocked/static)** — current job/timeline are hidden; direct history calls are refused before database access. |
| PRIV-03 | User has View Salary but not View Job History. | **Pass (mocked)** — `canSeeSalary` refuses; both rights are required. |

The automated checks are in `web/src/test/unit/api/hr/hr-permissions-ui.test.jsx`, `web/src/test/unit/api/hr/hr-per-right-permissions.test.jsx`, and `web/src/test/unit/api/hr/jobhistory.service.test.jsx`.

## Bugs and follow-up

No bugs were found in the automated checks. No bug issue was created because no reproducible application failure was observed. Complete the live-account cases in an authorized isolated project, create one bug issue for each failure, and update this matrix with actual account/browser results before treating the acceptance criteria as complete.
