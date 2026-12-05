import { requirePageAccess } from '@/lib/auth/guard';
import { navGroups } from '@/lib/auth/nav';
import { allowedReports, runReport } from '@/lib/reports/service';
import dash from '../dashboard/dashboard.module.css';
import Sidebar from '../dashboard/Sidebar';
import TopBar from '../dashboard/TopBar';
import DashFooter from '../dashboard/DashFooter';
import ReportsClient from './ReportsClient';

// S4-DEV-04: Reports module, part 1 (Product Master List, Active Employees, All Employees, Employee Job History).
export default async function ReportsPage() {
  // Server-side check: typing /reports without the "reports" right redirects to /dashboard.
  // /api/reports/[report] runs the same check again, and so does the service for each report's own right.
  const user = await requirePageAccess('reports');

  // Only the reports this person holds the right for become tabs. This only decides what is DRAWN: the service
  // refuses any other report even if the request is typed by hand.
  const tabs = await allowedReports(user);

  // The first tab is loaded here so the page opens with its rows already in place; the other tabs load when clicked.
  let initial = null;
  let initialError = null;
  if (tabs.length) {
    try {
      initial = await runReport(user, tabs[0].key);
    } catch (e) {
      console.error('[reports] could not load the first report:', e);
      initialError = 'Could not load this report. Please try again.';
    }
  }

  return (
    <div className={dash.shell}>
      <div className={dash.orbs} aria-hidden="true">
        <i className={dash.stars} />
        <b className={dash.o1} />
        <b className={dash.o2} />
        <b className={dash.o3} />
      </div>

      <Sidebar groups={navGroups(user)} active="reports" />

      <main className={dash.main}>
        <TopBar
          title="Reports"
          role={user.role}
          roleLabel={user.roleLabel}
          firstName={user.firstName}
          email={user.email}
        />
        <ReportsClient
          tabs={tabs.map(({ key, label, ranked }) => ({ key, label, ranked: !!ranked }))}
          initial={initial}
          initialError={initialError}
        />
        <DashFooter />
      </main>
    </div>
  );
}
