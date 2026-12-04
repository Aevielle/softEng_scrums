const {
  currentEffdate,
  filterHistory,
  newestFirst,
} = require('@/lib/jobhistory/filter');
const {
  isRealDate,
  validateHistoryInput,
} = require('@/lib/jobhistory/form');

const validInput = {
  effdate: '2024-02-29',
  jobcode: 'J001',
  deptcode: 'D01',
  salary: '45000.50',
};

describe('S3-TST-03 job-history rules', () => {
  it('accepts real leap dates and rejects impossible or malformed dates', () => {
    expect(isRealDate('2024-02-29')).toBe(true);
    expect(isRealDate('2025-02-29')).toBe(false);
    expect(isRealDate('2024-2-09')).toBe(false);
  });

  it('validates required history fields and returns salary as a number', () => {
    expect(validateHistoryInput(validInput)).toEqual({
      ok: true,
      value: { ...validInput, salary: 45000.5 },
    });
    expect(validateHistoryInput({ ...validInput, jobcode: '' }).ok).toBe(false);
  });

  it.each([0, -1, '1.234', '10000000'])('rejects invalid salary %s', (salary) => {
    expect(validateHistoryInput({ ...validInput, salary }).ok).toBe(false);
  });

  it('does not read or return a salary for a viewer without the salary right', () => {
    const result = validateHistoryInput({ ...validInput, salary: 99999999 }, false);
    expect(result).toEqual({
      ok: true,
      value: { effdate: validInput.effdate, jobcode: validInput.jobcode, deptcode: validInput.deptcode },
    });
  });

  it('orders history newest first and filters deleted rows from current-row selection', () => {
    const rows = [
      { effdate: '2021-01-01', jobcode: 'J001', deptcode: 'D01', status: 'Active' },
      { effdate: '2023-01-01', jobcode: 'J002', deptcode: 'D01', status: 'Active' },
      { effdate: '2024-01-01', jobcode: 'J003', deptcode: 'D02', status: 'Inactive' },
    ];
    expect(newestFirst(rows).map((row) => row.effdate)).toEqual(['2024-01-01', '2023-01-01', '2021-01-01']);
    expect(currentEffdate(rows)).toBe('2023-01-01');
    expect(filterHistory(rows, 'Inactive')).toEqual([rows[2]]);
    expect(currentEffdate(filterHistory(rows, 'Inactive'))).toBeNull();
  });

  it('returns no current date when all rows are deleted or the history is empty', () => {
    expect(currentEffdate([])).toBeNull();
    expect(currentEffdate([{ effdate: '2024-01-01', status: 'Inactive' }])).toBeNull();
  });

  it('keeps User-shaped rows when filtering by an Admin status tab', () => {
    const rows = [{ effdate: '2024-01-01', jobcode: 'J001', deptcode: 'D01' }];
    expect(filterHistory(rows, 'Inactive')).toEqual(rows);
  });
});
