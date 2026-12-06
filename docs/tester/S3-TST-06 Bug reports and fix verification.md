# S3-TST-06: Bug Reports and Fix Verification

## Latest verification — 2026-12-06 (isolated test backend)

**Branch:** `test/s3-tst-06-live-verification`, based on latest `main` (`bbbbbda`).
**Environment:** Dedicated isolated Supabase project configured through the ignored `web/.env.test-database`; migrations 001–021 and disposable test accounts were already provisioned. No Docker was used, and no application code or environment file was changed. The built-in demo Superadmin was used for browser access because real Admin/Superadmin sign-in requires email delivery, while `GMAIL_USER` is not configured.

| Test group | Result |
|---|---|
| Sprint 3 HR helper, service, and mocked permission suites | **Pass** — 5 suites, 101 tests |
| Demo Superadmin sign-in and dashboard | **Pass** — authenticated and opened the dashboard against the isolated project |
| Real seeded Admin/Superadmin sign-in | **Blocked** — login returned HTTP 502 because the test environment has no `GMAIL_USER` for the required verification email |
| Live HR page | **Fail** — `/hr` returns HTTP 500: `[42703] column employee.stamp does not exist`; reported as bug #337 |
| Future-effective job-history current-row behavior | **Open / not retested live** — existing bug #299 has no merged fix; the HR page failure blocks its live UI repro |

The five passing suites were `departments-jobs.test.jsx`, `employees.test.jsx`, `jobhistory.test.jsx`, `jobhistory.service.test.jsx`, and `hr-per-right-permissions.test.jsx`. Exact command, from `web/`:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_SERVICE_ROLE_KEY = 'unit-test-placeholder'
$env:NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-placeholder'
$env:SUPABASE_ANON_KEY = 'unit-test-placeholder'
.\node_modules\.bin\jest.cmd --runInBand --silent `
  src/test/unit/api/hr/departments-jobs.test.jsx `
  src/test/unit/api/hr/employees.test.jsx `
  src/test/unit/api/hr/jobhistory.test.jsx `
  src/test/unit/api/hr/jobhistory.service.test.jsx `
  src/test/unit/api/hr/hr-per-right-permissions.test.jsx
```

For the live run, `next dev --hostname 127.0.0.1` served the app from `web/` with process environment loaded from `.env.test-database`, `NEXT_PUBLIC_SUPABASE_URL` set from `SUPABASE_URL`, and `DEMO_LOGIN=true` for the built-in demo account. The home page, demo Superadmin login, and dashboard succeeded. Opening `/hr` failed before the employee list rendered. The current application selects `employee.stamp`, but none of migrations 001–021 adds that column to `public.employee`; the failure was reproduced against the newly migrated database and reported as #337.

The prior helper-level check of `currentEffdate()` with active rows dated `2020-01-01` and `9999-12-31` returned `9999-12-31` as current, confirming the known behavior in #299. Its fix has not merged, and the live UI/database retest remains pending. Keep #299 open; neither bug issue was closed.

## Previous run — 2026-12-04

**Run date:** 2026-12-04
**Scope:** Sprint 3 Human Resources tests and any fix follow-up observed during this run.

## Summary

| Category | Result |
|---|---|
| Sprint 3 HR unit tests | Pass — 4 suites, 89 tests |
| Sprint 3 bugs identified | 1 — #299, future-effective job history is shown as current |
| Bugs fixed and retested | 0 — no merged fix was available during this run |
| Sprint 3 bugs still open | 1 — #299; live reproduction and fix verification remain pending |
| Live account/UI/database checks | Not run — configured test target is non-loopback; no authorization to register accounts or modify remote test data was available |

## Bug reports

### #299 — Future-effective job history is shown as current

- **Steps:** In an isolated test database, create an employee with a job-history row effective today; add a second active row with a valid future effective date; open the profile and Job History dialog.
- **Expected:** Current job follows the `effdate <= CURRENT_DATE` rule in `v_employee_current_job`. A future row is not marked Current before its effective date.
- **Observed from implementation:** `getProfile()` uses the first entry from `buildTimeline()` and the dialog uses `currentEffdate()`. Both select the newest active date without filtering future dates. `validateHistoryInput()` permits any real date. The result is a source-confirmed mismatch; the live UI/database repro is not yet run.
- **Status:** Open. Reproduce in an isolated test database, implement a fix, and rerun the steps before closing the issue.

This is the only Sprint 3 bug report from this review. The 8 S1/S2 unit-test timeouts recorded in [S3-TST-05](./S3-TST-05%20Regression%20test%20of%20Sprints%201-2.md) were caused by unavailable local Supabase test infrastructure and are not attributed to an application defect.

## Verification log

| Bug | Fix PR | Retest command / steps | Result | Issue status |
|---|---|---|---|---|
| #299 | None yet | Pending an implementation PR; repeat the isolated-database steps above. | Not retested; no fix merged. | Open |

Do not close a bug Issue until its fix has merged and the retest result is recorded. Keep each distinct bug in its own Issue with reproduction steps, expected behavior, and observed behavior.
