# S3-TST-06: Bug Reports and Fix Verification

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
