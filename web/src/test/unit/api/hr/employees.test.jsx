const {
  countByStatus,
  filterEmployees,
} = require('@/lib/employees/filter');
const {
  nextEmpNo,
  validateEmployeeInput,
} = require('@/lib/employees/form');

const employeeInput = {
  lastname: 'Santos',
  firstname: 'Maria',
  gender: 'F',
  birthdate: '1990-04-15',
  hiredate: '2020-06-01',
  sepdate: '',
};

describe('S3-TST-02 employee rules', () => {
  const employees = [
    {
      empno: 'E-001',
      lastname: 'Santos',
      firstname: 'Maria',
      gender: 'F',
      birthdate: '1990-04-15',
      hiredate: '2020-06-01',
      sepdate: null,
      status: 'Active',
      stamp: 'CREATED test',
    },
    {
      empno: 'E-004',
      lastname: 'Dela Cruz',
      firstname: 'Juan',
      gender: 'M',
      birthdate: '1980-03-20',
      hiredate: '2015-02-01',
      sepdate: '2022-10-30',
      status: 'Inactive',
      stamp: 'DELETED test',
    },
  ];

  it('searches names in either order and by dates without case or outer-space sensitivity', () => {
    expect(filterEmployees(employees, { q: '  maria santos ' })).toEqual([employees[0]]);
    expect(filterEmployees(employees, { q: 'santos maria' })).toEqual([employees[0]]);
    expect(filterEmployees(employees, { q: '2022-10-30' })).toEqual([employees[1]]);
  });

  it('applies Admin status filters and preserves User-shaped active rows', () => {
    expect(filterEmployees(employees, { status: 'Inactive' })).toEqual([employees[1]]);
    const userRows = [{ ...employees[0] }];
    delete userRows[0].status;
    delete userRows[0].stamp;
    expect(filterEmployees(userRows, { status: 'Active' })).toEqual(userRows);
    expect(countByStatus(employees)).toEqual({ Active: 1, Inactive: 1, All: 2 });
  });

  it('allocates the next employee number without reusing a deleted number', () => {
    expect(nextEmpNo(['E-001', 'E-004', 'TEMP'])).toBe('E-005');
    expect(nextEmpNo([])).toBe('E-001');
  });

  it('normalizes a valid input and treats a blank optional separation date as null', () => {
    expect(validateEmployeeInput(employeeInput)).toEqual({
      ok: true,
      value: { ...employeeInput, sepdate: null },
    });
  });

  it('rejects a separation date before the hire date', () => {
    const result = validateEmployeeInput({ ...employeeInput, sepdate: '2020-05-31' });
    expect(result).toMatchObject({
      ok: false,
      error: { title: 'Wrong Dates', fields: ['sepdate'] },
    });
  });

  it('rejects a hire date before birth and impossible calendar dates', () => {
    const earlyHire = validateEmployeeInput({ ...employeeInput, hiredate: '1990-04-14' });
    expect(earlyHire).toMatchObject({
      ok: false,
      error: { title: 'Wrong Dates', fields: ['hiredate'] },
    });
    expect(validateEmployeeInput({ ...employeeInput, birthdate: '1990-02-30' }).ok).toBe(false);
  });

  it('rejects missing required fields and unsupported gender values', () => {
    expect(validateEmployeeInput({ ...employeeInput, firstname: '' }).ok).toBe(false);
    expect(validateEmployeeInput({ ...employeeInput, gender: 'X' }).ok).toBe(false);
  });
});
