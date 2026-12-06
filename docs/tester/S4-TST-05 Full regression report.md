# S4-TST-05: Full Regression Report

## Scope and environment

The automated Sprint 1–4 regression was rerun on branch `test/s4-tst-05-headless-regression`, based on `main` at `bbbbbda`. Unit and integration suites ran directly with Jest; browser tests ran headlessly against the isolated backend configured in `web/.env.test-database`. The original `web/.env.test` was used only for the read-only login-test subset. No Docker was used, and no secret values are recorded here.

The E2E suite temporarily disabled verification on the isolated backend because its email provider is unavailable. Verification was restored to `true` after the run. The report records automated checks only; it is not a full manual sign-off or completion of the registration-to-report journey.

## Results

| Test group | Result |
|---|---|
| Unit tests | **Pass** — 37 suites, 471 tests |
| Integration tests | **Fail** — 4 suites passed, 1 failed; 8 tests passed, 1 failed. Registration failed because case-insensitive role lookup matches duplicate `User`/`USER` rows; tracked in #341. |
| Headless Playwright E2E | **Fail** — 20 passed, 2 failed, 0 skipped (22 total). Failures are tracked in #343 and #344. |
| Original `.env.test` login subset | **Pass** — 5 tests, read-only; no writes or deletes were performed. |
| Full registration-to-report journey | **Not completed** — registration and report access could not be connected into one successful flow; see #341 and the E2E failures. |
| Manual test matrix across Sprints 1–4 | **Not run** — this rerun covers automated unit, integration, and browser suites, not every manual test case. |

### Headless browser outcomes

| Area | Result |
|---|---|
| Customer authorization, list, status, and filtering | **Pass** |
| Customer form validation and creation | **Fail** — `POST /api/customers` returned HTTP 500 because `customer.stamp` is `timestamp with time zone`, while the application writes a text audit stamp; #344. |
| Login success and invalid-password handling | **Pass** |
| Role menus, rights buttons, hidden-page access, and direct APIs | **Pass, except:** a User's `GET /api/products` returned HTTP 500 because `pricehist.stamp` is absent from the migration-created database; #343. |
| User Management add, edit, approve, role change, Admin restrictions, last-Superadmin guard | **Pass** |

Screenshots from the headless run are saved under `web/src/test/e2e/screenshots/`, including [customer creation failure](../../web/src/test/e2e/screenshots/CUS-13-CUS-14-add-customer-fail-2026-12-06.png) and [User product API failure](../../web/src/test/e2e/screenshots/user-direct-api-requests-are-refused-for-hidden-rights-failed-2026-12-06.png).

## Commands and exact results

From `web/`, with non-secret test settings loaded from the relevant environment:

```powershell
.\node_modules\.bin\jest.cmd --runInBand src/test/unit
```

Result: **Pass** — 37 suites, 471 tests.

```powershell
.\node_modules\.bin\jest.cmd --runInBand src/test/integration
```

Result: **Fail** — 4 suites passed, 1 failed; 8 tests passed, 1 failed. The failed registration integration case returned PGRST116 because the role lookup matched duplicate case-variant User roles (#341).

With the isolated `web/.env.test-database` values loaded into the process and `PLAYWRIGHT_HEADLESS=true`:

```powershell
$env:BASE_URL = 'http://127.0.0.1:3000'
.\node_modules\.bin\playwright.cmd test --workers=1
```

Result: **Fail** — 20 passed, 2 failed, 0 skipped (22 total). The two failures are described above and tracked in #343 and #344.

The read-only login subset against the original `web/.env.test` configuration:

```powershell
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/auth/login.test.jsx
```

Result: **Pass** — 5 tests. The suite was run without any write or delete operation against that project.

## Failures and outstanding work

- #341 — registration fails when the case-insensitive role lookup matches both `User` and `USER`.
- #343 — product listing and Product Master List fail because `pricehist.stamp` is missing from the migration-created schema.
- #344 — customer creation fails because the application audit text is incompatible with the `customer.stamp` timestamp type.
- The complete manual Sprint 1–4 test matrix and full registration-to-report flow remain unverified. Do not treat this report as final test sign-off.

## Summary

The automated regression completed with 37/37 unit suites passing, 4/5 integration suites passing, and 20/22 headless browser tests passing. All three confirmed failures are linked to bug issues (#341, #343, #344). The full manual and end-to-end acceptance criteria remain incomplete.
