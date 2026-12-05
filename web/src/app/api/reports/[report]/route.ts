import { NextResponse } from 'next/server';
import { authorizeApi } from '@/lib/auth/guard';
import { fail } from '@/lib/users/service';
import { runReport } from '@/lib/reports/service';

// GET /api/reports/product-master | active-employees | all-employees | job-history[?empno=E-001]  (S4-DEV-04)
// Same rule as the page: not signed in -> 401, no access to the Reports module -> 403, and then the service checks the
// report's OWN right (and, for Employee Job History, "View Job History") before anything is read. Reports only read data,
// so there is no body and nothing to forge across sites.
export async function GET(req: Request, ctx: { params: Promise<{ report: string }> }) {
  const auth = await authorizeApi('reports');
  if (!auth.ok) return auth.response;

  try {
    const { report } = await ctx.params;
    const empno = new URL(req.url).searchParams.get('empno');
    return NextResponse.json({ report: await runReport(auth.user, report, { empno }) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return fail(e);
  }
}
