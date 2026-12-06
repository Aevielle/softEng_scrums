jest.mock('@/lib/auth/guard', () => ({
  authorizeApi: jest.fn(),
}));
jest.mock('@/lib/reports/service', () => ({
  runReport: jest.fn(),
}));

import { authorizeApi } from '@/lib/auth/guard';
import { runReport } from '@/lib/reports/service';
import { GET } from '@/app/api/reports/[report]/route';

describe('S4-TST-03 report API route authorization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([401, 403])('returns %s and does not call the report service when module authorization fails', async (status) => {
    const response = Response.json({ code: status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN' }, { status });
    authorizeApi.mockResolvedValue({ ok: false, response });

    const result = await GET(new Request('http://localhost/api/reports/top-sales'), {
      params: Promise.resolve({ report: 'top-sales' }),
    });

    expect(result.status).toBe(status);
    expect(runReport).not.toHaveBeenCalled();
  });

  it('passes query filters to the service and disables caching', async () => {
    const user = { id: 1, role: 'user' };
    const report = { key: 'top-sales', rows: [] };
    authorizeApi.mockResolvedValue({ ok: true, user });
    runReport.mockResolvedValue(report);

    const result = await GET(new Request('http://localhost/api/reports/top-sales?from=2026-03-01&to=2026-03-31&topn=5'), {
      params: Promise.resolve({ report: 'top-sales' }),
    });

    expect(runReport).toHaveBeenCalledWith(user, 'top-sales', {
      empno: null,
      from: '2026-03-01',
      to: '2026-03-31',
      topn: '5',
    });
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(await result.json()).toEqual({ report });
  });
});
