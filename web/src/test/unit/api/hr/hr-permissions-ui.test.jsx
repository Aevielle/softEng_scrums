jest.mock('@/lib/auth/guard', () => ({
  requirePageAccess: jest.fn(),
}));
jest.mock('@/lib/auth/rights', () => ({
  rightsFor: jest.fn(),
}));
jest.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: { from: jest.fn() },
}));
jest.mock('@/lib/employees/service', () => ({
  listEmployees: jest.fn(),
}));
jest.mock('@/lib/departments/service', () => ({
  listDepartments: jest.fn(),
}));
jest.mock('@/lib/jobs/service', () => ({
  listJobs: jest.fn(),
}));
jest.mock('@/app/dashboard/Sidebar', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));
jest.mock('@/app/dashboard/TopBar', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));
jest.mock('@/app/dashboard/DashFooter', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));
jest.mock('@/app/hr/HrClient', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { requirePageAccess } from '@/lib/auth/guard';
import { rightsFor } from '@/lib/auth/rights';
import { listEmployees } from '@/lib/employees/service';
import { listDepartments } from '@/lib/departments/service';
import { listJobs } from '@/lib/jobs/service';
import { accessFor } from '@/lib/auth/permissions';
import { navGroups } from '@/lib/auth/nav';
import { DEPARTMENT_RIGHTS } from '@/lib/departments/rights';
import { EMPLOYEE_RIGHTS } from '@/lib/employees/rights';
import { JOB_RIGHTS } from '@/lib/jobs/rights';
import { JOBHISTORY_RIGHTS } from '@/lib/jobhistory/rights';
import Sidebar from '@/app/dashboard/Sidebar';
import HrClient from '@/app/hr/HrClient';
import HrPage from '@/app/hr/page';
import DepartmentsTab from '@/app/hr/DepartmentsTab';
import EmployeesTab from '@/app/hr/EmployeesTab';
import HistoryDialog from '@/app/hr/HistoryDialog';
import HistoryForm from '@/app/hr/HistoryForm';
import JobsTab from '@/app/hr/JobsTab';
import EmployeeProfile from '@/app/hr/employees/[empno]/EmployeeProfile';

const employee = {
  empno: 'E-001',
  firstname: 'Ada',
  lastname: 'Lovelace',
  gender: 'Female',
  birthdate: '1990-01-01',
  hiredate: '2020-01-01',
  sepdate: null,
  status: 'Active',
  stamp: 'CREATED test',
};
const department = { deptcode: 'D-001', deptname: 'Engineering', status: 'Active', stamp: 'CREATED test' };
const job = { jobcode: 'J-001', jobdesc: 'Engineer', status: 'Active', stamp: 'CREATED test' };
const history = {
  effdate: '2025-01-01',
  jobcode: 'J-001',
  deptcode: 'D-001',
  salary: 90000,
  status: 'Active',
  stamp: 'CREATED test',
};

function userFor(role, allowed = ['hr']) {
  return {
    id: 1,
    role,
    roleLabel: role,
    firstName: 'Test',
    email: `${role}@example.invalid`,
    allowed: accessFor(role, allowed),
  };
}

async function pageFor(user, grants = []) {
  requirePageAccess.mockResolvedValue(user);
  rightsFor.mockResolvedValue({ has: (right) => user.role !== 'user' || grants.includes(right) });
  listEmployees.mockResolvedValue([employee]);
  listDepartments.mockResolvedValue([department]);
  listJobs.mockResolvedValue([job]);
  return HrPage();
}

function pageElements(page) {
  const children = React.Children.toArray(page.props.children);
  const sidebar = children.find((child) => child.type === Sidebar);
  const main = children.find((child) => child.type === 'main');
  const mainChildren = React.Children.toArray(main.props.children);
  return {
    sidebar,
    client: mainChildren.find((child) => child.type === HrClient),
  };
}

describe('S3-TST-04 HR menu and action visibility', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(['superadmin', 'admin'])('%s receives the HR menu and every action right', async (role) => {
    const user = userFor(role);
    const page = await pageFor(user);
    const { sidebar, client } = pageElements(page);

    expect(navGroups(user).flatMap((group) => group.items).map((item) => item.key)).toContain('hr');
    expect(sidebar.props.groups.flatMap((group) => group.items).map((item) => item.key)).toContain('hr');
    expect(client.props).toMatchObject({
      isAdmin: true,
      perm: { add: true, edit: true, del: true, restore: true },
      histPerm: { view: true, salary: true, add: true, edit: true, del: true },
      deptPerm: { add: true, edit: true, del: true, restore: true },
      jobPerm: { add: true, edit: true, del: true, restore: true },
    });
  });

  it('shows the HR menu to a User with the module and passes only granted action rights to the UI', async () => {
    const grants = [
      DEPARTMENT_RIGHTS.add,
      JOB_RIGHTS.edit,
      EMPLOYEE_RIGHTS.delete,
      JOBHISTORY_RIGHTS.view,
      JOBHISTORY_RIGHTS.add,
    ];
    const user = userFor('user', ['hr']);
    const page = await pageFor(user, grants);
    const { sidebar, client } = pageElements(page);

    expect(sidebar.props.groups.flatMap((group) => group.items).map((item) => item.key)).toContain('hr');
    expect(client.props).toMatchObject({
      isAdmin: false,
      perm: { add: false, edit: false, del: true, restore: false },
      histPerm: { view: true, salary: false, add: true, edit: false, del: false },
      deptPerm: { add: true, edit: false, del: false, restore: false },
      jobPerm: { add: false, edit: true, del: false, restore: false },
    });
  });

  it('does not show HR in a User menu when the module is not granted', () => {
    expect(navGroups(userFor('user', [])).flatMap((group) => group.items).map((item) => item.key)).not.toContain('hr');
  });

  it('renders each table action only when its matching permission is granted', () => {
    const departmentHtml = renderToStaticMarkup(
      <DepartmentsTab initial={[department]} isAdmin={false} perm={{ add: true, edit: false, del: true, restore: false }} />
    );
    const jobHtml = renderToStaticMarkup(
      <JobsTab initial={[job]} isAdmin={false} perm={{ add: false, edit: true, del: false, restore: false }} />
    );
    const employeeHtml = renderToStaticMarkup(
      <EmployeesTab
        initial={[employee]}
        isAdmin={false}
        perm={{ add: false, edit: true, del: false, restore: false }}
        histPerm={{ view: false, add: true, edit: true, del: true, salary: false }}
      />
    );

    expect(departmentHtml).toContain('+ Add Department');
    expect(departmentHtml).toContain('>Delete</button>');
    expect(departmentHtml).not.toContain('>Edit</button>');
    expect(jobHtml).toContain('>Edit</button>');
    expect(jobHtml).not.toContain('+ Add Job');
    expect(jobHtml).not.toContain('>Delete</button>');
    expect(employeeHtml).toContain('>Edit</button>');
    expect(employeeHtml).not.toContain('+ Add Employee');
    expect(employeeHtml).not.toContain('>Delete</button>');
    expect(employeeHtml).not.toContain('>History</button>');
  });

  it.each([
    ['Add Department', DepartmentsTab, department, 'add', '+ Add Department'],
    ['Edit Department', DepartmentsTab, department, 'edit', '>Edit</button>'],
    ['Delete Department', DepartmentsTab, department, 'del', '>Delete</button>'],
    ['Add Job', JobsTab, job, 'add', '+ Add Job'],
    ['Edit Job', JobsTab, job, 'edit', '>Edit</button>'],
    ['Delete Job', JobsTab, job, 'del', '>Delete</button>'],
    ['Add Employee', EmployeesTab, employee, 'add', '+ Add Employee'],
    ['Edit Employee', EmployeesTab, employee, 'edit', '>Edit</button>'],
    ['Delete Employee', EmployeesTab, employee, 'del', '>Delete</button>'],
  ])('%s button follows its corresponding permission', (_label, Component, row, field, buttonText) => {
    const render = (granted) => {
      const perm = { add: false, edit: false, del: false, restore: false, [field]: granted };
      return renderToStaticMarkup(
        <Component
          initial={[row]}
          isAdmin={false}
          perm={perm}
          histPerm={{ view: false, add: false, edit: false, del: false, salary: false }}
        />
      );
    };

    expect(render(false)).not.toContain(buttonText);
    expect(render(true)).toContain(buttonText);
  });

  it.each([
    ['Restore Department', DepartmentsTab, { ...department, status: 'Inactive' }],
    ['Restore Job', JobsTab, { ...job, status: 'Inactive' }],
    ['Restore Employee', EmployeesTab, { ...employee, status: 'Inactive' }],
  ])('%s is available only when restore permission is granted', (_label, Component, row) => {
    const render = (restore, isAdmin = true) =>
      renderToStaticMarkup(
        <Component
          initial={[row]}
          isAdmin={isAdmin}
          perm={{ add: false, edit: false, del: false, restore }}
          histPerm={{ view: false, add: false, edit: false, del: false, salary: false }}
        />
      );

    expect(render(false)).not.toContain('Restore');
    expect(render(true)).toContain('Restore');
    expect(render(false, false)).not.toContain('Restore');
  });

  it('shows the Employee History button only with View Job History', () => {
    const render = (view) =>
      renderToStaticMarkup(
        <EmployeesTab
          initial={[employee]}
          isAdmin={false}
          perm={{ add: false, edit: false, del: false, restore: false }}
          histPerm={{ view, add: false, edit: false, del: false, salary: false }}
        />
      );

    expect(render(false)).not.toContain('>History</button>');
    expect(render(true)).toContain('>History</button>');
  });

  it('shows Edit and Delete history actions only with their matching rights', () => {
    const render = (perm) => {
      const state = [
        [[history], jest.fn()],
        [[], jest.fn()],
        [[], jest.fn()],
        [null, jest.fn()],
        ['Active', jest.fn()],
        [null, jest.fn()],
        [null, jest.fn()],
      ];
      const useState = jest.spyOn(React, 'useState');
      state.forEach(([value, setValue]) => useState.mockImplementationOnce(() => [value, setValue]));
      try {
        return renderToStaticMarkup(
          <HistoryDialog emp={employee} isAdmin={false} perm={perm} onClose={() => {}} notify={() => {}} />
        );
      } finally {
        useState.mockRestore();
      }
    };

    const editOnly = render({ add: false, edit: true, del: false, salary: true });
    const deleteOnly = render({ add: false, edit: false, del: true, salary: true });
    expect(editOnly).toContain('>Edit</button>');
    expect(editOnly).not.toContain('>Delete</button>');
    expect(deleteOnly).not.toContain('>Edit</button>');
    expect(deleteOnly).toContain('>Delete</button>');
  });

  it('hides salary and the Add History action unless View History, View Salary, and Add rights are all present', () => {
    const employeeProfile = {
      employee,
      canViewHistory: false,
      current: null,
      timeline: [{ effdate: '2025-01-01', kind: 'job', jobcode: 'J-001', jobdesc: 'Engineer', deptcode: 'D-001', deptname: 'Engineering', salary: 90000 }],
    };
    const hiddenProfile = renderToStaticMarkup(<EmployeeProfile profile={employeeProfile} isAdmin={false} />);
    const noSalaryDialog = renderToStaticMarkup(
      <HistoryDialog emp={employee} isAdmin={false} perm={{ add: true, edit: true, del: true, salary: false }} onClose={() => {}} notify={() => {}} />
    );
    const noAddDialog = renderToStaticMarkup(
      <HistoryDialog emp={employee} isAdmin={false} perm={{ add: false, edit: true, del: true, salary: true }} onClose={() => {}} notify={() => {}} />
    );
    const salaryDialog = renderToStaticMarkup(
      <HistoryDialog emp={employee} isAdmin={false} perm={{ add: true, edit: true, del: true, salary: true }} onClose={() => {}} notify={() => {}} />
    );
    const noSalaryForm = renderToStaticMarkup(
      <HistoryForm mode="add" empno="E-001" jobs={[job]} departments={[department]} canSalary={false} onClose={() => {}} onSaved={() => {}} notify={() => {}} />
    );

    expect(hiddenProfile).toContain('Job details are hidden');
    expect(hiddenProfile).toContain('The job history is hidden');
    expect(hiddenProfile).not.toContain('90,000');
    expect(noSalaryDialog).not.toContain('<th>Salary</th>');
    expect(noSalaryDialog).not.toContain('+ Add History');
    expect(noAddDialog).not.toContain('+ Add History');
    expect(salaryDialog).toContain('<th>Salary</th>');
    expect(salaryDialog).toContain('+ Add History');
    expect(noSalaryForm).not.toContain('hf-salary');
  });
});
