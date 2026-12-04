import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { createSale, listSales } from '@/lib/sales/service';
import { filterSales, type StatusTab } from '@/lib/sales/filter';
import { SALES_RIGHTS } from '@/lib/sales/rights';
import { authorizeSaleWrite } from '@/lib/sales/http';

// GET /api/sales?q=acme&status=Inactive
// Same rule as the page: no "sales" right, no data. A User always gets Active rows only, whatever ?status= says.
export async function GET(req: Request) {
  const auth = await authorizeApi('sales');
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const isAdmin = auth.user.role !== 'user';
    const s = searchParams.get('status');
    const status: StatusTab = isAdmin && (s === 'Active' || s === 'Inactive') ? s : 'All';

    const rows = await listSales(auth.user);
    return NextResponse.json({ sales: filterSales(rows, { q: searchParams.get('q') ?? '', status }) });
  } catch (e) {
    return fail(e);
  }
}

// POST /api/sales  { salesdate, custno, empno }
// Needs the "Add Sale" right, checked first on the server (not just by hiding the button).
// The transaction number, total, Status and Stamp are filled in here; anything the browser sends for them is ignored.
// 201 { sale } | 400 | 401 | 403 | 415
export async function POST(req: Request) {
  const gate = await authorizeSaleWrite(req, SALES_RIGHTS.add);
  if (!gate.ok) return gate.response;

  try {
    return NextResponse.json(await createSale(gate.user, gate.body), { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
