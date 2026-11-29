import type { CurrentUser } from '@/lib/auth/permissions';
import { hasRight } from '@/lib/auth/rights';
import { listDepartments } from '@/lib/departments/service';
import { listJobs } from '@/lib/jobs/service';
import { isActive } from '@/lib/jobhistory/filter';
import { listHistory } from '@/lib/jobhistory/service';
import { JOBHISTORY_RIGHTS } from '@/lib/jobhistory/rights';
import type { EmployeeRow } from './filter';
import { getEmployee } from './service';
import { buildTimeline, type TimelineEntry } from './timeline';

// Everything the employee profile page shows, decided in ONE place so the page cannot show more than the viewer
// may see (S3-DEV-07). Nothing here is trusted from the browser: the page calls it on the server.

export type CurrentJob = { jobcode: string; jobdesc: string; deptcode: string; deptname: string; since: string };

export type Profile = {
  employee: EmployeeRow;
  /** False when the viewer does not hold "View Job History": then there is no current job and no timeline at all. */
  canViewHistory: boolean;
  current: CurrentJob | null;
  /** Newest first. Active changes only: deleted history rows are not job changes (Admins still see them in the dialog). */
  timeline: TimelineEntry[];
};

/**
 * Whether this viewer may see salaries on the timeline.
 * S3-DEV-08 (salary rules) is the ticket that decides this. Until it lands the rule is the same as the Job History
 * dialog: whoever may view the job history sees its salaries. When S3-DEV-08 adds its right (the mockup calls it
 * "View Salary (in Job History)"), change ONLY this function; the rest of the page already copes with a missing salary.
 */
async function canSeeSalary(_actor: CurrentUser): Promise<boolean> {
  return true;
}

/**
 * The profile of one employee, or null when it does not exist for this viewer (a User never learns that a deleted
 * employee exists: it is "not found", as in the list).
 *  - Employee details: same rules as the list (Admins also get Status and Stamp).
 *  - Current job, department and the timeline need the "View Job History" right. Job titles and salaries are personal
 *    data (Data Privacy Act of 2012, RA 10173), so without that right they are left out, not just hidden on screen.
 */
export async function getProfile(actor: CurrentUser, empno: string): Promise<Profile | null> {
  const employee = await getEmployee(actor, empno);
  if (!employee) return null;

  if (!(await hasRight(actor, JOBHISTORY_RIGHTS.view))) {
    return { employee, canViewHistory: false, current: null, timeline: [] };
  }

  const [history, jobs, departments, showSalary] = await Promise.all([
    listHistory(actor, empno), // checks the right again, newest first
    listJobs(actor),
    listDepartments(actor),
    canSeeSalary(actor),
  ]);

  const jobName = (code: string) => jobs.find((j) => j.jobcode === code)?.jobdesc ?? code;
  const deptName = (code: string) => departments.find((d) => d.deptcode === code)?.deptname ?? code;

  const rows = history.filter(isActive).map((r) => (showSalary ? r : { ...r, salary: undefined }));
  const timeline = buildTimeline(rows, { job: jobName, dept: deptName });

  const latest = timeline[0]; // newest first, so this is the entry with the latest effective date
  const current: CurrentJob | null = latest
    ? { jobcode: latest.jobcode, jobdesc: latest.jobdesc, deptcode: latest.deptcode, deptname: latest.deptname, since: latest.effdate }
    : null;

  return { employee, canViewHistory: true, current, timeline };
}
