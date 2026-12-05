// The Reports module (S4-DEV-04 part 1; Top Customers / Top Products / Top Sales follow in part 2).
// Browser-safe: no server-only imports, so the page, the API route and the service share ONE list of reports.
//
// Each report has a right of its own (Rights dialog, module "Reports"): a User can open a report only after an Admin
// ticks it. The strings below must match rights_catalogue.right_name exactly, the same way Customer / Product /
// Job History rights do. They are the names shown in Rilaneh's Rights dialog (one right per report tab).
// Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts).

export const REPORT_RIGHTS = {
  productMaster: 'Product Master List',
  activeEmployees: 'Active Employees',
  allEmployees: 'All Employees',
  jobHistory: 'Employee Job History',
} as const;

export type ReportRightName = (typeof REPORT_RIGHTS)[keyof typeof REPORT_RIGHTS];

export type ReportKey = 'product-master' | 'active-employees' | 'all-employees' | 'job-history';

export type ReportDef = {
  key: ReportKey;
  /** Tab label (same as the right's name). */
  label: string;
  /** Heading above the table, as in Figures 29 to 33. */
  title: string;
  /** Small line under the heading (Figure 31). */
  note?: string;
  right: ReportRightName;
};

/** Tab order of Figures 29 to 33. */
export const REPORTS: ReportDef[] = [
  { key: 'product-master', label: 'Product Master List', title: 'Product Master List (Current Price)', right: REPORT_RIGHTS.productMaster },
  {
    key: 'active-employees',
    label: 'Active Employees',
    title: 'Active Employees (Not Separated)',
    note: 'Employees with no separation date.',
    right: REPORT_RIGHTS.activeEmployees,
  },
  { key: 'all-employees', label: 'All Employees', title: 'All Employees (Including Separated)', right: REPORT_RIGHTS.allEmployees },
  { key: 'job-history', label: 'Employee Job History', title: 'Employee Job History', right: REPORT_RIGHTS.jobHistory },
];

export const findReport = (key: string): ReportDef | undefined => REPORTS.find((r) => r.key === key);

// ---------------------------------------------------------------------------
// What a report sends to the browser. The server fills every cell with the text to show (money and dates already
// formatted), so the screen, Print and Save as PDF always show exactly the same thing.
// ---------------------------------------------------------------------------

export type ReportColumn = {
  key: string;
  label: string;
  /** code = bold identifier, date = never wraps, money = right-aligned, status = coloured pill. */
  kind?: 'code' | 'date' | 'money' | 'status';
};

export type ReportRow = Record<string, string>;

export type ReportEmployeeOption = { empno: string; label: string };

export type ReportResult = {
  key: ReportKey;
  title: string;
  note?: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  /** Employee Job History only: who can be chosen, and who the rows belong to. */
  employees?: ReportEmployeeOption[];
  empno?: string;
};
