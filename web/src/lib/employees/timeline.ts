// Pure helpers for the employee profile timeline (S3-DEV-07). No server-only imports: safe in the browser too.

export type TimelineEntry = {
  /** DATE column, "YYYY-MM-DD" text: shown as-is, never run through Date (no time-zone shift). */
  effdate: string;
  jobcode: string;
  jobdesc: string;
  deptcode: string;
  deptname: string;
  /** Missing when the viewer may not see salaries (the S3-DEV-08 rules decide that; see lib/employees/profile.ts). */
  salary?: number;
  /** What this entry changed compared with the one before it. */
  kind: ChangeKind;
  /** True for the entry with the latest effective date: that is the current job. */
  current: boolean;
};

export type ChangeKind = 'start' | 'job' | 'transfer' | 'job+transfer' | 'salary';

export const KIND_LABEL: Record<ChangeKind, string> = {
  start: 'First job on record',
  job: 'Job change',
  transfer: 'Transfer',
  'job+transfer': 'Job change and transfer',
  salary: 'Salary change',
};

type Step = { effdate: string; jobcode: string; deptcode: string };

/** What changed from `prev` (the older entry) to `next`. A salary-only change is the fallback. */
export function changeKind(prev: Step | null, next: Step): ChangeKind {
  if (!prev) return 'start';
  const job = prev.jobcode !== next.jobcode;
  const dept = prev.deptcode !== next.deptcode;
  if (job && dept) return 'job+transfer';
  if (job) return 'job';
  if (dept) return 'transfer';
  return 'salary';
}

/**
 * Builds the timeline from ACTIVE history rows, NEWEST first (same order as the Job History dialog).
 * The entry with the latest effective date is the current job. Each entry is compared with the next older one to
 * say what changed; the oldest entry is the first job on record. Two active rows never share a date for one
 * employee (S3-DBA-02), so the order is unambiguous.
 */
export function buildTimeline<T extends Step & { salary?: number }>(
  rows: T[],
  name: { job: (code: string) => string; dept: (code: string) => string }
): TimelineEntry[] {
  const oldestFirst = [...rows].sort((a, b) => a.effdate.localeCompare(b.effdate));
  const entries = oldestFirst.map((r, i): TimelineEntry => ({
    effdate: r.effdate,
    jobcode: r.jobcode,
    jobdesc: name.job(r.jobcode),
    deptcode: r.deptcode,
    deptname: name.dept(r.deptcode),
    ...(r.salary === undefined ? {} : { salary: r.salary }),
    kind: changeKind(i === 0 ? null : oldestFirst[i - 1], r),
    current: i === oldestFirst.length - 1,
  }));
  return entries.reverse();
}
