import { requirePageAccess } from '@/lib/auth/guard';
import { navGroups } from '@/lib/auth/nav';
import { rightsFor } from '@/lib/auth/rights';
import { listSales, listSaleOptions, peekNextTransNo } from '@/lib/sales/service';
import { SALES_RIGHTS } from '@/lib/sales/rights';
import { LINE_RIGHTS } from '@/lib/salesdetail/rights';
import dash from '../dashboard/dashboard.module.css';
import Sidebar from '../dashboard/Sidebar';
import TopBar from '../dashboard/TopBar';
import DashFooter from '../dashboard/DashFooter';
import SalesClient from './SalesClient';

export default async function SalesPage() {
  // Server-side check: anyone without the "sales" module who types /sales is sent back to the dashboard with
  // the "no rights" banner. /api/sales runs the same check again.
  const user = await requirePageAccess('sales');

  // The service decides what each role receives: Admins get all rows plus Status/Stamp,
  // a User gets Active rows without those two columns.
  const rows = await listSales(user);
  const isAdmin = user.role !== 'user';

  // Which buttons to show. Admins hold every right; a User only the ones ticked in the Rights dialog.
  // This only hides buttons: /api/sales checks the same rights again before anything is saved.
  const rights = await rightsFor(user);
  const perm = {
    add: rights.has(SALES_RIGHTS.add),
    edit: rights.has(SALES_RIGHTS.edit),
    del: rights.has(SALES_RIGHTS.del), // the Delete button (Restore is Admin only)
    details: rights.has(SALES_RIGHTS.details), // the Details button
  };
  // What the Sale Details dialog may offer. Hiding is only a courtesy: every line route checks the same rights again.
  const linePerm = {
    add: rights.has(LINE_RIGHTS.add),
    edit: rights.has(LINE_RIGHTS.edit),
    del: rights.has(LINE_RIGHTS.del),
  };

  // Drop-down contents and the locked number are only needed by someone who can open the form.
  const canForm = perm.add || perm.edit;
  const options = canForm ? await listSaleOptions() : { customers: [], employees: [] };
  const nextNo = perm.add ? await peekNextTransNo() : '';

  return (
    <div className={dash.shell}>
      <div className={dash.orbs} aria-hidden="true">
        <i className={dash.stars} />
        <b className={dash.o1} />
        <b className={dash.o2} />
        <b className={dash.o3} />
      </div>

      <Sidebar groups={navGroups(user)} active="sales" />

      <main className={dash.main}>
        <TopBar
          title="Sales Management"
          role={user.role}
          roleLabel={user.roleLabel}
          firstName={user.firstName}
          email={user.email}
        />
        <SalesClient initial={rows} isAdmin={isAdmin} perm={perm} linePerm={linePerm} options={options} nextNo={nextNo} />
        <DashFooter />
      </main>
    </div>
  );
}