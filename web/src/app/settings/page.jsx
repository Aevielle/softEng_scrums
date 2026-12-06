import { requirePageAccess } from '@/lib/auth/guard';
import { navGroups } from '@/lib/auth/nav';
import { getSettings } from '@/lib/settings/service';
import dash from '../dashboard/dashboard.module.css';
import Sidebar from '../dashboard/Sidebar';
import TopBar from '../dashboard/TopBar';
import DashFooter from '../dashboard/DashFooter';
import SettingsClient from './SettingsClient';

// System Settings: SUPERADMIN ONLY. An Admin or User who types /settings is sent back to the dashboard,
// and /api/settings checks the role again.
export default async function SettingsPage() {
  const user = await requirePageAccess('settings');

  return (
    <div className={dash.shell}>
      <div className={dash.orbs} aria-hidden="true">
        <i className={dash.stars} />
        <b className={dash.o1} />
        <b className={dash.o2} />
        <b className={dash.o3} />
      </div>

      <Sidebar groups={navGroups(user)} active="settings" />

      <main className={dash.main}>
        <TopBar
          title="System Settings"
          role={user.role}
          roleLabel={user.roleLabel}
          firstName={user.firstName}
          email={user.email}
        />
        <SettingsClient initial={await getSettings()} demo={user.id === null} />
        <DashFooter />
      </main>
    </div>
  );
}
