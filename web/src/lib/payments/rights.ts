// Rights for the Payments dialog (S4-DEV-03). Rilaneh's mockup gives payments NO rights of their own: Add Payment is
// controlled by the Sales rights, so the rights catalogue and the Rights dialog stay as they are (no new SQL).
//   - Seeing the payments of a sale: just the "sales" module (same as the mockup's Payments button).
//   - Adding a payment: the "Add Sale" right, checked on the server.
// Admin and Superadmin hold every right (see rightsFor in lib/auth/rights.ts).
import { SALES_RIGHTS } from '@/lib/sales/rights';

export const PAYMENT_RIGHTS = {
  add: SALES_RIGHTS.add,
} as const;

export type PaymentRightName = (typeof PAYMENT_RIGHTS)[keyof typeof PAYMENT_RIGHTS];