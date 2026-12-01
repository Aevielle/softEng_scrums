# S2-TST-05: Sprint 1 Regression Test

Related task: #109

**Run date:** 2026-12-01
**Environment:** `web/.env.test`
**Scope:** Sprint 1 register/authentication, User Management, and role-rights automated tests.

## How to Run This Regression

Use Windows PowerShell from the repository root. Ensure `web/.env.test` points to the test database and has `ALLOW_SEED=true`; never run the seed script against production data. Install the project dependencies and Playwright Chromium before testing.

```powershell
Set-Location 'web'

# Seeds the test accounts automatically through the pretest script, then runs Jest.
npm test -- --runInBand

# These E2E commands use the seeded accounts above.
npx playwright test src/test/e2e/login.spec.ts --project=chromium --workers=1
npx playwright test src/test/e2e/role-rights.spec.ts --project=chromium --workers=1
```

The User Management suite is serial: Playwright stops later cases after the first failure. Run each case separately to get a Pass/Fail result for every case:

```powershell
$cases = @(
  'Superadmin adds a user',
  'Superadmin edits, blocks, and unblocks a User',
  'Superadmin approves a pending account',
  'Superadmin makes a User an Admin',
  'Admin cannot see or edit a Superadmin',
  'last active Superadmin cannot be blocked or demoted'
)

foreach ($case in $cases) {
  Write-Host "`n=== $case ==="
  npx playwright test src/test/e2e/user-man.spec.ts --project=chromium --workers=1 --grep "$case"
  if ($LASTEXITCODE -eq 0) {
    Write-Host "Pass: $case"
  } else {
    Write-Host "Fail: $case"
  }
}
```

If running Playwright without first running Jest, seed the test accounts with `npm run seed:user`. Capture each result and its screenshot; report each failure as a bug Issue manually. The role-rights test clears the seeded regular user's `user_permission` rows, so run it last or restore that test account's rights before other tests that depend on them. Playwright screenshots are saved under `web/src/test/e2e/screenshots/`.

## Summary

| Test group | Result |
|---|---|
| Jest unit and integration suite | **Pass** — 23 suites, 173 tests |
| Login Playwright E2E | **Pass** — 2 tests |
| User Management Playwright E2E | **Fail** — 1 passed, 5 failed when each case was run independently |
| Role-rights Playwright E2E | **Pass** — 9 tests |

The full User Management Playwright run stopped after its first failure because the suite is configured serially. Each of its six cases was then run individually. The results below reflect those individual reruns. The edit, approval, role-change, and last-Superadmin actions failed while waiting for their updates to complete; the last-Superadmin demotion check was not reached after the block request timed out.

## Sprint 1 Results

### Register, authentication, sessions, and password flows

**Command:** `npm test -- --runInBand` (run from `web/`)
**Result:** **Pass** — 23 suites and 173 tests passed.

The current run passed the registration, login, logout, session/route protection, set-password, reset-password, and database integration tests. This includes the previously reported `must_change_password` database-column failures and the set-password confirmation-mismatch case; neither failed in this rerun.

The available browser tests also covered the dashboard landing after a successful login and rejection of an incorrect password. Registration and password set/reset have Jest/API and database integration coverage. No browser E2E spec for registration or forgot-password was found, and the current Jest suite has no dedicated forgot-password request test.

### Login E2E

**Command:** `npx playwright test src/test/e2e/login.spec.ts --project=chromium --workers=1` (run from `web/`)
**Result:** **Pass** — 2 tests.

- [Successful sign-in and dashboard](../../web/src/test/e2e/screenshots/sign-in-test-2026-12-01.png)
- [Incorrect password rejected](../../web/src/test/e2e/screenshots/invalid-email-pass-2026-12-01.png)

### User Management E2E

**Command:** `npx playwright test src/test/e2e/user-man.spec.ts --project=chromium --workers=1` (run from `web/`), followed by an individual `--grep` run for each case.

| Test case | Result | Observed result | Screenshot |
|---|---|---|---|
| Superadmin adds a User | **Fail** | The initial run timed out waiting for the “User added” confirmation. On the individual rerun, the test timed out waiting for the identity-verification heading; the screenshot captured the verification screen after the timeout. | [Redacted verification-screen screenshot](../../web/src/test/e2e/screenshots/superadmin-adds-a-user-failed-2026-12-01.png) |
| Superadmin edits, blocks, and unblocks a User | **Fail** | The edit remained in its saving state and the expected PATCH response did not arrive within the test timeout. Block and unblock were not reached. | [Timed-out edit screenshot](../../web/src/test/e2e/screenshots/superadmin-edits-blocks-and-unblocks-a-user-timedOut-2026-12-01.png) |
| Superadmin approves a pending account | **Fail** | The approve request did not complete within the test timeout; the account remained pending in the captured screen. | [Timed-out approval screenshot](../../web/src/test/e2e/screenshots/superadmin-approves-a-pending-account-timedOut-2026-12-01.png) |
| Superadmin makes a User an Admin | **Fail** | The role did not change to Admin before the assertion timed out. | [Role-change screenshot](../../web/src/test/e2e/screenshots/superadmin-makes-a-user-an-admin-failed-2026-12-01.png) |
| Admin cannot see or edit a Superadmin | **Pass** | The Admin session completed the visibility and direct-edit checks. | [Passing screenshot](../../web/src/test/e2e/screenshots/admin-cannot-see-or-edit-a-superadmin-passed-2026-12-01.png) |
| Last active Superadmin cannot be blocked or demoted | **Fail** | The block PATCH request timed out before a response; the demotion check was not reached. | [Timed-out protection screenshot](../../web/src/test/e2e/screenshots/last-active-superadmin-cannot-be-blocked-or-demoted-timedOut-2026-12-01.png) |

### Role-rights E2E

**Command:** `npx playwright test src/test/e2e/role-rights.spec.ts --project=chromium --workers=1`
**Result:** **Pass** — 9 tests.

The run passed the Superadmin, Admin, and User menu checks; customer-button visibility checks; hidden-module denial; direct API authorization checks; and Admin protection of Superadmin accounts. Per-test screenshots were captured:

#### Superadmin menus
![Superadmin menus](../../web/src/test/e2e/screenshots/superadmin-sees-all-modules-and-administration-menus-passed-2026-12-01.png)
#### Admin menus
![Admin menus](../../web/src/test/e2e/screenshots/admin-sees-business-modules-and-user-management-but-not-system-settings-passed-2026-12-01.png)
#### User with no granted rights
![User with no granted rights](../../web/src/test/e2e/screenshots/user-with-no-granted-rights-sees-no-business-or-administration-menus-passed-2026-12-01.png)
#### Superadmin customer buttons
![Superadmin customer buttons](../../web/src/test/e2e/screenshots/superadmin-sees-customer-right-buttons-passed-2026-12-01.png)
#### Admin customer buttons
![Admin customer buttons](../../web/src/test/e2e/screenshots/admin-sees-customer-right-buttons-passed-2026-12-01.png)
#### User denied hidden modules and actions
![User denied hidden modules and actions](../../web/src/test/e2e/screenshots/user-with-no-rights-cannot-open-hidden-modules-or-actions-directly-passed-2026-12-01.png)
#### Superadmin direct API access
![Superadmin direct API access](../../web/src/test/e2e/screenshots/superadmin-direct-api-requests-are-allowed-passed-2026-12-01.png)
#### Admin direct API access
![Admin direct API access](../../web/src/test/e2e/screenshots/admin-direct-api-requests-are-allowed-passed-2026-12-01.png)
#### User direct API denial
![User direct API denial](../../web/src/test/e2e/screenshots/user-direct-api-requests-are-refused-for-hidden-rights-passed-2026-12-01.png)

## Bug-Issue Follow-up

Five User Management cases failed. Their bug-issue drafts are in `web/create-bug-issues.sh`. The script previews by default; pass `--create` only when ready to publish the five Issues to GitHub. No GitHub Issues have been created yet.
