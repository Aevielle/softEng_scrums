/**
 * How the Rights dialog groups and orders rights (Figures 37-40 + Rilaneh Marie's mockup).
 * Values are rights_catalogue.right_id. The dialog reads the NAMES from the database;
 * this file only decides module titles and the order the checkboxes appear in
 * (two columns, filled left-to-right, top-to-bottom).
 *
 * A right that exists in rights_catalogue but is not listed here is still shown,
 * at the end of its module, so a newly added right never silently disappears.
 */
export type ModuleLayout = {
  moduleId: number;
  title: string;
  /** right_ids in display order. */
  order: number[];
  /**
   * Optional: right_names in display order. When present it wins over `order`, so a right can be put in its place
   * without knowing the id the database gave it (used for Human Resources, where "View Salary (in Job History)" sits
   * right after "View Job History", as in Rilaneh's mockup).
   */
  names?: string[];
};

export const RIGHTS_LAYOUT: ModuleLayout[] = [
  { moduleId: 1, title: 'Customer Management', order: [3, 2, 1] },
  { moduleId: 2, title: 'Product Management', order: [9, 8, 7, 6, 5, 4] },
  {
    moduleId: 3,
    title: 'Human Resources',
    order: [22, 21, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10],
    // Same order as the mockup's Rights dialog (two columns, left to right). The salary right is the new one.
    names: [
      'Add Job',
      'Edit Job',
      'Delete Job',
      'Add Department',
      'Edit Department',
      'Delete Department',
      'Add Employee',
      'Edit Employee',
      'Delete Employee',
      'View Job History',
      'View Salary (in Job History)',
      'Add Job History',
      'Edit Job History',
      'Delete Job History',
    ],
  },
  { moduleId: 4, title: 'Sales', order: [29, 28, 27, 26, 25, 24, 23] },
  { moduleId: 5, title: 'Reports', order: [36, 32, 35, 31, 34, 30, 33] },
];

/**
 * rights_catalogue.module_id values a NEW User has switched on from day one (Student Guide Figure 8):
 * Customers (1), Products (2) and Sales (4). Human Resources (3) and Reports (5) stay off until granted.
 */
export const DEFAULT_USER_MODULE_IDS: number[] = [1, 2, 4];

/** rights_catalogue.module_id -> the sidebar/page module the user may open. */
export const MODULE_ID_TO_KEY = {
  1: 'customers',
  2: 'products',
  3: 'hr',
  4: 'sales',
  5: 'reports',
} as const;


const norm = (name: string) => name.trim().toLowerCase();

/**
 * Where a right sits inside its module: by `names` when the layout has them, otherwise by `order` (right_id).
 * A right that is in neither list goes to the end (highest id first), so it never silently disappears.
 */
export function rankInModule(layout: ModuleLayout, right: { rightId: number; name: string }): number {
  if (layout.names) {
    const i = layout.names.findIndex((n) => norm(n) === norm(right.name));
    if (i !== -1) return i;
  } else {
    const i = layout.order.indexOf(right.rightId);
    if (i !== -1) return i;
  }
  return 1000 - right.rightId; // unlisted: after every listed right, newest first
}

/** Sorts one module's rights for display (Rights dialog and the Request access list). */
export function sortModuleRights<T extends { rightId: number; name: string }>(layout: ModuleLayout, rights: T[]): T[] {
  return [...rights].sort((a, b) => rankInModule(layout, a) - rankInModule(layout, b));
}