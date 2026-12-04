// Per-action rights for the Sale Details dialog (line items). These strings must match rights_catalogue.right_name
// exactly (the Rights dialog writes those names into user_permission; the names come from Rilaneh's mockup).
// Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts).
// "View Sale Details" is the same right the Details button on the Sales list needs (see lib/sales/rights.ts).

export const LINE_RIGHTS = {
  view: 'View Sale Details',
  add: 'Add Sale Detail',
  edit: 'Edit Sale Detail',
  del: 'Delete Sale Detail',
} as const;

export type LineRightName = (typeof LINE_RIGHTS)[keyof typeof LINE_RIGHTS];
