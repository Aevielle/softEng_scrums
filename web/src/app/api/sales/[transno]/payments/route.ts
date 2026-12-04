import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { addPayment, getPayments } from '@/lib/payments/service';
import { PAYMENT_RIGHTS } from '@/lib/payments/rights';
import { authorizePaymentWrite } from '@/lib/payments/http';

// GET /api/sales/T-001/payments
// Needs the "sales" module. A User gets Active payments only, without Status / Stamp.
// 200 { sale, deleted, payments, summary, canAdd, nextOr } | 401 | 403 | 404
export async function GET(_req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await getPayments(auth.user, transno));
  } catch (e) {
    return fail(e);
  }
}

// POST /api/sales/T-001/payments  { orno, paydate, amount }
// Needs the "Add Sale" right, checked first on the server (not just by hiding the button). The sale comes from the
// URL and must exist; the amount must be more than 0 and not more than the balance; the OR No must be unique.
// Status and Stamp are filled in here; anything the browser sends for them is ignored.
// 201 { payment, summary } | 400 | 401 | 403 | 404 | 409 | 415
export async function POST(req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const gate = await authorizePaymentWrite(req, PAYMENT_RIGHTS.add);
  if (!gate.ok) return gate.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await addPayment(gate.user, transno, gate.body), { status: 201 });
  } catch (e) {
    return fail(e);
  }
}