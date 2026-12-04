# S3-TST-04: HR Salary Visibility and Per-Right Permission Tests

## Setup and safety

Use registered, approved Superadmin, Admin, and User accounts in an isolated test database. For User scenarios, test both a User granted the specific right and a User without it. Include a history record with salary, and never use production personal data.

The configured `.env.test` target is not loopback. Live account registration/approval, permission changes, and UI/API browser checks were therefore **not run**; no accounts or database rows were changed. The Jest checks below use mocked identities and authorization lookups.

```powershell
Set-Location 'web'
.\node_modules\.bin\jest.cmd --runInBand src/test/unit/api/hr/hr-per-right-permissions.test.jsx
```

**Result key:** Pass | Fail | Not run (live account case not executed)

## Run summary

| Test group | Result |
|---|---|
| Mocked HR server permission gates and salary masking | **Pass** — 1 suite, 64 tests |
| Registered/approved account, menu, and button checks | **Not run** — requires authorized access to the non-loopback test project. |

## Per-right matrix

For each action right, verify the HR menu is available only when the User has the HR module right; the matching button is visible only when the action is allowed; and direct API requests are independently checked by the server. Admin and Superadmin are expected to hold all rights. "Granted User" means the User has the HR module right and the listed action rights.

| Role | HR right / scenario | Menu (expected / actual) | Button (expected / actual) | Server (expected / actual) |
|---|---|---|---|---|
| Superadmin | All Department, Job, Employee, and Job History rights | Visible / Not run | All applicable actions visible / Not run | Allowed / Pass (mocked) |
| Admin | All Department, Job, Employee, and Job History rights | Visible / Not run | All applicable actions visible / Not run | Allowed / Pass (mocked) |
| User granted | Add Department | Visible / Not run | Add Department visible / Not run | Allowed / Pass (mocked) |
| User missing | Add Department | Visible only with HR module / Not run | Add Department hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Edit Department | Visible / Not run | Edit Department visible / Not run | Allowed / Pass (mocked) |
| User missing | Edit Department | Visible only with HR module / Not run | Edit Department hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Delete Department | Visible / Not run | Delete Department visible / Not run | Allowed / Pass (mocked) |
| User missing | Delete Department | Visible only with HR module / Not run | Delete Department hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User | Restore Department | Visible only with HR module / Not run | Restore hidden / Not run | 403 FORBIDDEN even if other rights are granted / Pass (mocked) |
| User granted | Add Job | Visible / Not run | Add Job visible / Not run | Allowed / Pass (mocked) |
| User missing | Add Job | Visible only with HR module / Not run | Add Job hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Edit Job | Visible / Not run | Edit Job visible / Not run | Allowed / Pass (mocked) |
| User missing | Edit Job | Visible only with HR module / Not run | Edit Job hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Delete Job | Visible / Not run | Delete Job visible / Not run | Allowed / Pass (mocked) |
| User missing | Delete Job | Visible only with HR module / Not run | Delete Job hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User | Restore Job | Visible only with HR module / Not run | Restore hidden / Not run | 403 FORBIDDEN even if other rights are granted / Pass (mocked) |
| User granted | Add Employee | Visible / Not run | Add Employee visible / Not run | Allowed / Pass (mocked) |
| User missing | Add Employee | Visible only with HR module / Not run | Add Employee hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Edit Employee | Visible / Not run | Edit Employee visible / Not run | Allowed / Pass (mocked) |
| User missing | Edit Employee | Visible only with HR module / Not run | Edit Employee hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User granted | Delete Employee | Visible / Not run | Delete Employee visible / Not run | Allowed / Pass (mocked) |
| User missing | Delete Employee | Visible only with HR module / Not run | Delete Employee hidden / Not run | 403 FORBIDDEN / Pass (mocked) |
| User | Restore Employee | Visible only with HR module / Not run | Restore hidden / Not run | 403 FORBIDDEN even if other rights are granted / Pass (mocked) |
| User granted | View Job History | Visible / Not run | History button and timeline visible / Not run | GET allowed / Pass (mocked) |
| User missing | View Job History | Visible only with HR module / Not run | History button, timeline, current job, and salary hidden / Not run | GET/add/edit/delete refused with 403 / Pass (mocked) |
| User granted | View Salary (in Job History), with View Job History | Visible / Not run | Salary visible / Not run | Salary returned / Pass (mocked) |
| User missing | View Salary (in Job History), with View Job History | Visible / Not run | Salary hidden / Not run | History allowed without a salary field / Pass (mocked) |
| User granted | Add Job History plus View Job History and View Salary | Visible / Not run | Add History visible / Not run | POST allowed / Pass (mocked) |
| User missing | Add Job History or a required view/salary right | Visible / Not run | Add History hidden / Not run | POST refused with 403 / Pass (mocked) |
| User granted | Edit Job History plus View Job History | Visible / Not run | Edit visible / Not run | PATCH allowed / Pass (mocked) |
| User missing | Edit Job History or View Job History | Visible / Not run | Edit hidden / Not run | PATCH refused with 403 / Pass (mocked) |
| User granted | Delete Job History plus View Job History | Visible / Not run | Delete visible / Not run | DELETE allowed / Pass (mocked) |
| User missing | Delete Job History or View Job History | Visible / Not run | Delete hidden / Not run | DELETE refused with 403 / Pass (mocked) |

## Privacy checks

| ID | Scenario and steps | Pass | Fail | Result |
|---|---|---|---|---|
| PRIV-01 | As a User with View Job History but without View Salary, call the history API and inspect every row and the profile timeline. | History is available, but no response row or timeline entry has a `salary` property; the Salary column is absent. | Salary appears in response payloads, UI, or timeline. | Pass (mocked API/service) |
| PRIV-02 | As a User without View Job History, open an employee profile and directly request history and salary-bearing writes. | Current job and timeline are omitted; direct requests return 403 before reading or mutating history. | Data is hidden only in the UI or a direct request succeeds. | Pass (mocked authorization gate) |
| PRIV-03 | As a User with View Salary but without View Job History, request the profile/history. | Salary remains unavailable because both rights are required. | Salary is returned with only the salary right. | Pass (mocked access helper) |

The automated checks in `web/src/test/unit/api/hr/hr-per-right-permissions.test.jsx` exercise all server action gates, role grant/denial behavior, restore restrictions, and salary masking. Menu/button visibility and real approved accounts remain unverified until the live-account cases can be run safely.

## Bugs

No bugs are recorded from the mocked checks. File one GitHub bug Issue per failure found during live-account testing; do not close a bug until its fix has been retested.
