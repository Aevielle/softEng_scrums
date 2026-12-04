# Sprint 3 Planning Notes

Sprint 3 module: Human Resources
Final presentation: December 7, 2026

## Goal
The Human Resources screens work: departments, jobs, employees, job history, and the employee profile. Salary and job history are only shown to people who have the View Job History right, and the server checks it.

## Who did what
| Person | Tasks | What they cover |
|---|---|---|
| Paolo | S3-DEV-01 to 08 | Departments, jobs, employees, job history, profile, salary visibility |
| Geliz | S3-DBA-01 to 06 | Current job view, job history validation, link users to employees, delete rules, HR demo data, backup and restore |
| Marie | S3-UIX-01 to 05 | Wireframes, job timeline design, mockups, usability review |
| Cheska | S3-TST-01 to 06 | Test cases, job history tests, salary visibility tests, regression, bug reports |
| Kim | S3-SM-01 to 05 | Planning, carryover, mid-sprint check, velocity and risks, review |

30 tasks in total, all on the GitHub board with a checklist and an assignee.

## Order we planned
1. Marie's wireframes (S3-UIX-01, 02) and Geliz's current job view and validation (S3-DBA-01, 02), so Paolo can build from them.
2. Paolo builds departments and jobs first, because they are the same pattern as customers. Then employees and job history.
3. Cheska tests each screen as soon as it is merged.
4. Last: the salary visibility rule (S3-DEV-08), the usability review, and the backup script.

## Risks we saw
- Salary and birth date are personal data (Data Privacy Act, RA 10173), so the server must refuse them without the right.
- The separation date and the status are two different things. An employee can have both.
- We only had until December 7, so we kept reviews quick but still real.

## How we tracked progress
The merged PRs in our Planned Tasks sheet and the GitHub board.
