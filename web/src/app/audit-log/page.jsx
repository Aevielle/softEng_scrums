import { requirePageAccess } from '@/lib/auth/guard';
import { navGroups } from '@/lib/auth/nav';
import { auditUserOptions, listAudit } from '@/lib/audit/service';
import dash from '../dashboard/dashboard.module.css';
import Sidebar from '../dashboard/Sidebar';
import TopBar from '../dashboard/TopBar';
import DashFooter from '../dashboard/DashFooter';
import AuditClient from './AuditClient';

// S4-DEV-08: Audit log viewer, SUPERADMIN ONLY.
export default async function AuditLogPage() {
  // Server-side check: an Admin or a User who types /audit-log is sent back to /dashboard.
  // /api/audit-log runs the same check, and the service checks the role once more before it reads anything.
  const user = await requirePageAccess('audit');

  // The first page opens already filled in; the filters ask the API for the others.
  let initial = null;
  let users = [];
  let initialError = null;
  try {
    [initial, users] = await Promise.all([listAudit(user, {}), auditUserOptions(user)]);
  } catch (e) {
    console.error('[audit-log] could not load the first page:', e);
    initialError = 'Could not load the audit log. Please try again.';
  }

  return (
    <div className={dash.shell}>
      <div className={dash.orbs} aria-hidden="true">
        <i className={dash.stars} />
        <b className={dash.o1} />
        <b className={dash.o2} />
        <b className={dash.o3} />
      </div>

      <Sidebar groups={navGroups(user)} active="audit" />

      <main className={dash.main}>
        <TopBar
          title="Audit Log"
          role={user.role}
          roleLabel={user.roleLabel}
          firstName={user.firstName}
          email={user.email}
        />
        <AuditClient initial={initial} initialError={initialError} users={users} />
        <DashFooter />
      </main>
    </div>
  );
}
