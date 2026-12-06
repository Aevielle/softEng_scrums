# Final Report: Hope, Inc. ERP

Group 4. Using our Planned Tasks sheet, the GitHub board, and what the team told me.

## What we built
Hope, Inc. ERP is a database-driven business system for the fictitious company Hope, Inc. It keeps customers, products, employees and sales in one place, with role-based access, soft delete and an audit trail.

| Module | Sprint | What it does |
|---|---|---|
| User Management | 1 | Register, sign in, forgot password, approval inside the app, block users, rights |
| Customers | 2 | List and search, add, edit, delete and restore |
| Products | 2 | List, add, edit, delete and restore, price history |
| Human Resources | 3 | Departments, jobs, employees, job history, salary shown only with the right |
| Sales | 4 | Sales with line items, payments, balance |
| Reports | 4 | Seven reports with Print and Save as PDF, and the audit log viewer |

## The team
| Person | Role | Planned tasks | What they did |
|---|---|---|---|
| Paolo | Backend Developer | 32 | Built all the screens and code in Next.js and React |
| Geliz | DevSecOps and database | 24 | Supabase tables, migrations, queries, seed data, audit log, backup |
| Marie | UI/UX | 20 | Design system, wireframes, mockups, usability reviews |
| Cheska | Test Engineer | 24 | Test plan, test cases, bug reports, regression tests |
| Kim | Scrum Master | 20 | Board, rules, reviews and merges, sprint notes, reports |

All the team's tasks in the four sprints are finished. Each task is one pull request, and the links are in our Planned Tasks sheet. My own documents are in the docs folder.

## Sir's comments after the trial presentation
He asked for a better README, a confirmation email after registering, a working reset password, and approval of users inside the app. We fixed these before the final presentation.

## What went well
- The team told me everything went smoothly for them.
- All four sprints were finished, and every module is built.
- Our rules worked once we wrote them down: one Issue, one branch, one pull request, and a review before merging.
- The templates for Issues and pull requests made every task look the same.

## What was hard
- In Sprint 1, the default User role was missing in the database, so Register failed until Geliz added it.
- Two Issues told two people to edit the same files, and a pull request was merged before it was reviewed. This caused a conflict, and I wrote the rules in our working agreement.
- Some Issues were closed before their pull request was merged. Our grade counts merged PRs, so I asked everyone to link them in the sheet.
- The Student Guide and Sir's SQL file had different lists for payment terms and units. We followed Sir's SQL.
- We had very little time before December 7, so we did Sprint 3 and Sprint 4 close together.

## What the team wants to change
The team told me they did not want to change anything.

## What I would do differently as Scrum Master
1. Check Sir's SQL file before I write the Issues, so the lists and IDs are right the first time.
2. Write every Issue so two people don't edit the same file.
3. Put all the sprints on the board earlier, and keep a weekly check of the sheet.
4. Ask for a review before every merge, from the first PR.
5. Start the retrospective questions earlier, in each sprint, and not at the end.
