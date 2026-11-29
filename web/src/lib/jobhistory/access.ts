import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight } from '@/lib/auth/rights';
import { JOBHISTORY_RIGHTS } from './rights';

// ONE place that answers "may this person see job history / salaries?" (S3-DEV-08).
// The Job History service, the employee profile and the reports (S4-DEV-04) all call these two functions, so the
// rule can never differ between screens. Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts),
// so they pass both checks; a User passes only with the right ticked in the Rights dialog.
// Birth dates and salaries are personal data (Data Privacy Act of 2012, RA 10173): the server decides, not the screen.

/** "View Job History": the History button, the timeline, the current job and the history rows. */
export async function canViewHistory(actor: CurrentUser): Promise<boolean> {
  return hasRight(actor, JOBHISTORY_RIGHTS.view);
}

/** Salaries need BOTH "View Job History" and "View Salary (in Job History)": a salary only makes sense inside the history. */
export async function canSeeSalary(actor: CurrentUser): Promise<boolean> {
  return (await canViewHistory(actor)) && (await hasRight(actor, JOBHISTORY_RIGHTS.salary));
}