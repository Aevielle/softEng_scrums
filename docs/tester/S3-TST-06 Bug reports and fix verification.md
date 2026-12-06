# S3-TST-06: Bug Reports and Fix Verification

## Latest verification refresh — 2026-12-06

**Branch:** `test/s3-tst-06-bug-verification-refresh`, based on latest `main` (`d180528`).
**Environment:** Local-only placeholder Supabase settings. No configured remote test database was accessed.

| Test group | Result |
|---|---|
| Sprint 3 HR helper, service, and mocked permission suites | **Pass** — 5 suites, 96 tests |
| Future-effective job-history current-row behavior | **Fail** — reproduced at the helper level; tracked by existing bug #299 |
| Live database, API, and UI cases from S3-TST-01 through S3-TST-04 | **Blocked / not run** — no local Supabase service or seeded test accounts; the configured `.env.test` target is non-loopback |
| Merged bug fixes retested | **None** — no fix for #299 has merged; it remains open |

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

The passing suites do not cover the future-effective-date defect. A direct check of `currentEffdate()` with active rows dated `2020-01-01` and `9999-12-31` returned `9999-12-31` as current, confirming the behavior in #299. The profile timeline also marks the newest effective date as current without filtering future dates. Bug #299 already has the `bug` label and contains reproduction steps, expected behavior, and observed behavior; it remains open pending a fix and live database/UI verification. No other product bug was found in the executed suites.

Live account, database-write, UI, and endpoint cases remain unrun because `127.0.0.1:54321` is unavailable. The configured `.env.test` project is non-loopback, and the HR cases create or modify employees, job histories, salary values, and permissions; it was not used. No bug was closed without a merged fix and retest.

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
