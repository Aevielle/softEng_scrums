const {
  filterDepartments,
  countByStatus: countDepartmentStatus,
} = require('@/lib/departments/filter');
const {
  nextDeptCode,
  validateDepartmentInput,
} = require('@/lib/departments/form');
const {
  filterJobs,
  countByStatus: countJobStatus,
} = require('@/lib/jobs/filter');
const {
  nextJobCode,
  validateJobInput,
} = require('@/lib/jobs/form');

describe('S3-TST-01 department and job rules', () => {
  describe('departments', () => {
    const departments = [
      { deptcode: 'D01', deptname: 'Human Resources', status: 'Active', stamp: 'CREATED test' },
      { deptcode: 'D02', deptname: 'Operations', status: 'Inactive', stamp: 'DELETED test' },
    ];

    it('searches department code and name without case or surrounding-space sensitivity', () => {
      expect(filterDepartments(departments, { q: '  HUMAN ' })).toEqual([departments[0]]);
      expect(filterDepartments(departments, { q: 'd02' })).toEqual([departments[1]]);
      expect(filterDepartments(departments, { q: ' ' })).toEqual(departments);
    });

    it('filters Admin rows by status and leaves User-shaped rows intact', () => {
      expect(filterDepartments(departments, { status: 'Inactive' })).toEqual([departments[1]]);
      const userRows = [{ deptcode: 'D01', deptname: 'Human Resources' }];
      expect(filterDepartments(userRows, { status: 'Active' })).toEqual(userRows);
      expect(countDepartmentStatus(departments)).toEqual({ Active: 1, Inactive: 1, All: 2 });
    });

    it('allocates the next unused numeric code, counting deleted codes', () => {
      expect(nextDeptCode(['D01', 'D03', 'ACT'])).toBe('D04');
      expect(nextDeptCode(['D99'])).toBeNull();
    });

    it('trims valid names and rejects blank or oversized names', () => {
      expect(validateDepartmentInput({ deptname: '  Finance  ' })).toEqual({
        ok: true,
        value: { deptname: 'Finance' },
      });
      expect(validateDepartmentInput({ deptname: '   ' }).ok).toBe(false);
      expect(validateDepartmentInput({ deptname: 'x'.repeat(31) }).ok).toBe(false);
    });
  });

  describe('jobs', () => {
    const jobs = [
      { jobcode: 'J001', jobdesc: 'Accountant', status: 'Active', stamp: 'CREATED test' },
      { jobcode: 'J002', jobdesc: 'Operations Lead', status: 'Inactive', stamp: 'DELETED test' },
    ];

    it('searches job code, description, status and stamp', () => {
      expect(filterJobs(jobs, { q: ' accountant ' })).toEqual([jobs[0]]);
      expect(filterJobs(jobs, { q: 'deleted' })).toEqual([jobs[1]]);
      expect(filterJobs(jobs, { q: ' ' })).toEqual(jobs);
    });

    it('filters Admin rows by status and leaves User-shaped rows intact', () => {
      expect(filterJobs(jobs, { status: 'Inactive' })).toEqual([jobs[1]]);
      const userRows = [{ jobcode: 'J001', jobdesc: 'Accountant' }];
      expect(filterJobs(userRows, { status: 'Active' })).toEqual(userRows);
      expect(countJobStatus(jobs)).toEqual({ Active: 1, Inactive: 1, All: 2 });
    });

    it('allocates the next unused numeric code, counting deleted codes', () => {
      expect(nextJobCode(['J001', 'J003', 'CLK1'])).toBe('J004');
      expect(nextJobCode(['J999'])).toBeNull();
    });

    it('trims valid descriptions and rejects blank or oversized descriptions', () => {
      expect(validateJobInput({ jobdesc: '  Accountant  ' })).toEqual({
        ok: true,
        value: { jobdesc: 'Accountant' },
      });
      expect(validateJobInput({ jobdesc: ' ' }).ok).toBe(false);
      expect(validateJobInput({ jobdesc: 'x'.repeat(31) }).ok).toBe(false);
    });
  });
});
