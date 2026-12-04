// Per-action rights for Sales Management. These strings must match rights_catalogue.right_name exactly
// (the Rights dialog writes those names into user_permission). One place, so the page, the buttons, the API
// routes and the service can never disagree about what a right is called.
// Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts).

export const SALES_RIGHTS = {
  add: 'Add Sale',
  edit: 'Edit Sale',
  del: 'Delete Sale',
  details: 'View Sale Details',
} as const;

export type SalesRightName = (typeof SALES_RIGHTS)[keyof typeof SALES_RIGHTS];
