import { notFound } from 'next/navigation';
import { requirePageAccess } from '@/lib/auth/guard';
import { navGroups } from '@/lib/auth/nav';
import { getProfile } from '@/lib/employees/profile';
import dash from '@/app/dashboard/dashboard.module.css';
import Sidebar from '@/app/dashboard/Sidebar';
import TopBar from '@/app/dashboard/TopBar';
import DashFooter from '@/app/dashboard/DashFooter';
import EmployeeProfile from './EmployeeProfile';

// /hr/employees/E-001   (S3-DEV-07)
// Same server-side gate as /hr: without access to the Human Resources module the visitor is sent back to the dashboard.
// getProfile() then decides, on the server, what this viewer may see; the browser only receives that.
export default async function EmployeeProfilePage({ params }) {
  const user = await requirePageAccess('hr');

  const { empno } = await params;
  const profile = await getProfile(user, empno);
  if (!profile) notFound(); // unknown employee, or a deleted one that a User may not know about

  return (
    <div className={dash.shell}>
      <div className={dash.orbs} aria-hidden="true">
        <i className={dash.stars} />
        <b className={dash.o1} />
        <b className={dash.o2} />
        <b className={dash.o3} />
      </div>

      <Sidebar groups={navGroups(user)} active="hr" />

      <main className={dash.main}>
        <TopBar
          title="Human Resources"
          role={user.role}
          roleLabel={user.roleLabel}
          firstName={user.firstName}
          email={user.email}
        />
        <EmployeeProfile profile={profile} isAdmin={user.role !== 'user'} />
        <DashFooter />
      </main>
    </div>
  );
}
