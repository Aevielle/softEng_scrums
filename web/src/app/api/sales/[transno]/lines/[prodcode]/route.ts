import { NextResponse } from 'next/server';
import { fail } from '@/lib/users/service';
import { deleteLine, updateLine } from '@/lib/salesdetail/service';
import { LINE_RIGHTS } from '@/lib/salesdetail/rights';
import { authorizeLineWrite } from '@/lib/salesdetail/http';

type Ctx = { params: Promise<{ transno: string; prodcode: string }> };

// PATCH /api/sales/T-001/lines/P-001  { prodcode, quantity }
// Needs the "Edit Sale Detail" right, checked first on the server. The Stamp becomes "EDITED <who> <when>".
// 200 { line, total, replaced } | 400 | 401 | 403 | 404 | 409 | 415
export async function PATCH(req: Request, ctx: Ctx) {
  const gate = await authorizeLineWrite(req, LINE_RIGHTS.edit);
  if (!gate.ok) return gate.response;

  const { transno, prodcode } = await ctx.params;
  try {
    return NextResponse.json(await updateLine(gate.user, transno, prodcode, gate.body));
  } catch (e) {
    return fail(e);
  }
}

// DELETE /api/sales/T-001/lines/P-001
// Needs the "Delete Sale Detail" right, checked first on the server. Soft delete: the line stays, the Stamp becomes
// "DELETED <who> <when>" and it stops counting toward the total. 200 { line, total } | 401 | 403 | 404 | 409
export async function DELETE(req: Request, ctx: Ctx) {
  const gate = await authorizeLineWrite(req, LINE_RIGHTS.del, { body: false });
  if (!gate.ok) return gate.response;

  const { transno, prodcode } = await ctx.params;
  try {
    return NextResponse.json(await deleteLine(gate.user, transno, prodcode));
  } catch (e) {
    return fail(e);
  }
}
