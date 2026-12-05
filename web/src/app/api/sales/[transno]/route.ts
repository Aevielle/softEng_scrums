import { NextResponse } from 'next/server';
import { fail } from '@/lib/users/service';
import { deleteSale, updateSale } from '@/lib/sales/service';
import { SALES_RIGHTS } from '@/lib/sales/rights';
import { authorizeSaleWrite } from '@/lib/sales/http';

// PATCH /api/sales/T-001  { salesdate, custno, empno }
// Needs the "Edit Sale" right, checked first on the server (the button being hidden is never enough).
// The transaction number cannot be changed here, and the Stamp becomes "EDITED <who> <when>".
// 200 { sale } | 400 | 401 | 403 | 404 | 409 (deleted) | 415
export async function PATCH(req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const gate = await authorizeSaleWrite(req, SALES_RIGHTS.edit);
  if (!gate.ok) return gate.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await updateSale(gate.user, transno, gate.body));
  } catch (e) {
    return fail(e);
  }
}

// DELETE /api/sales/T-001
// Needs the "Delete Sale" right, checked first on the server (the button being hidden is never enough). Soft delete: the
// sale stays, Status becomes Inactive and the Stamp becomes "DELETED <who> <when>". Refused with 409 while the sale still
// has active payments or active lines (Geliz's trg_check_children rule). 200 { sale } | 401 | 403 | 404 | 409
export async function DELETE(req: Request, ctx: { params: Promise<{ transno: string }> }) {
  const gate = await authorizeSaleWrite(req, SALES_RIGHTS.del, { body: false });
  if (!gate.ok) return gate.response;

  const { transno } = await ctx.params;
  try {
    return NextResponse.json(await deleteSale(gate.user, transno));
  } catch (e) {
    return fail(e);
  }
}