// The Reports module (S4-DEV-04 part 1: Product Master List and the employee reports; S4-DEV-05 part 2: Top Customers,
// Top Products and Top Sales with a date range and a Top N).
// Browser-safe: no server-only imports, so the page, the API route and the service share ONE list of reports.
//
// Each report has a right of its own (Rights dialog, module "Reports"): a User can open a report only after an Admin
// ticks it. The strings below must match rights_catalogue.right_name exactly, the same way Customer / Product /
// Job History rights do. They are the names shown in Rilaneh's Rights dialog (one right per report tab).
// Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts).

export const REPORT_RIGHTS = {
  topCustomers: 'Top Customers',
  topProducts: 'Top Products',
  topSales: 'Top Sales',
  productMaster: 'Product Master List',
  activeEmployees: 'Active Employees',
  allEmployees: 'All Employees',
  jobHistory: 'Employee Job History',
} as const;

export type ReportRightName = (typeof REPORT_RIGHTS)[keyof typeof REPORT_RIGHTS];

export type ReportKey =
  | 'top-customers'
  | 'product-master'
  | 'top-products'
  | 'active-employees'
  | 'all-employees'
  | 'job-history'
  | 'top-sales';

export type ReportDef = {
  key: ReportKey;
  /** Tab label (same as the right's name). */
  label: string;
  /** Heading above the table, as in Figures 29 to 33. */
  title: string;
  /** Small line under the heading (Figure 31). */
  note?: string;
  right: ReportRightName;
  /** Ranking report: has From date, To date and Top N inputs (S4-DEV-05). */
  ranked?: boolean;
};

/** Tab order of Figures 28 to 34. */
export const REPORTS: ReportDef[] = [
  { key: 'top-customers', label: 'Top Customers', title: 'Top Customers by Sales', right: REPORT_RIGHTS.topCustomers, ranked: true },
  { key: 'product-master', label: 'Product Master List', title: 'Product Master List (Current Price)', right: REPORT_RIGHTS.productMaster },
  { key: 'top-products', label: 'Top Products', title: 'Top Products by Sales Amount', right: REPORT_RIGHTS.topProducts, ranked: true },
  {
    key: 'active-employees',
    label: 'Active Employees',
    title: 'Active Employees (Not Separated)',
    note: 'Employees with no separation date.',
    right: REPORT_RIGHTS.activeEmployees,
  },
  { key: 'all-employees', label: 'All Employees', title: 'All Employees (Including Separated)', right: REPORT_RIGHTS.allEmployees },
  { key: 'job-history', label: 'Employee Job History', title: 'Employee Job History', right: REPORT_RIGHTS.jobHistory },
  { key: 'top-sales', label: 'Top Sales', title: 'Top Sales', right: REPORT_RIGHTS.topSales, ranked: true },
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
  /** Ranking reports only: the From / To / Top N the rows were made with (From / To are '' when left empty). */
  range?: { from: string; to: string; topn: number };
};
