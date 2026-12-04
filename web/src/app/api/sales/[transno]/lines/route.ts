import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { addLine, getSaleDetails } from '@/lib/salesdetail/service';
import { LINE_RIGHTS } from '@/lib/salesdetail/rights';
import { authorizeLineWrite } from '@/lib/salesdetail/http';

// GET /api/sales/T-001/lines
// Needs the "sales" module and the "View Sale Details" right (checked in the service). A User gets Active lines only,
// without Status / Stamp. 200 { sale, deleted, lines, total, options, prices } | 401 | 403 | 404
export async function GET(_req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await getSaleDetails(auth.user, transno));
  } catch (e) {
    return fail(e);
  }
}

// POST /api/sales/T-001/lines  { prodcode, quantity }
// Needs the "Add Sale Detail" right, checked first on the server. The unit price is NOT sent by the browser: it is
// read from the price history as of the sale's date. 201 { line, total } | 400 | 401 | 403 | 404 | 409 | 415
export async function POST(req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const gate = await authorizeLineWrite(req, LINE_RIGHTS.add);
  if (!gate.ok) return gate.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await addLine(gate.user, transno, gate.body), { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
