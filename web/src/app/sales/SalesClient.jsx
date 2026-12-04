'use client';

import { useEffect, useMemo, useState } from 'react';
import { countByStatus, customerLabel, employeeLabel, filterSales, formatTotal } from '@/lib/sales/filter';
import { nextTransNo } from '@/lib/sales/form';
import SaleForm from './SaleForm';
import SaleDetailsDialog from './SaleDetailsDialog';
import PaymentsDialog from './PaymentsDialog';
import styles from './sales.module.css';

const TABS = ['Active', 'Inactive', 'All'];
const byNo = (a, b) => a.transno.localeCompare(b.transno);

export default function SalesClient({ initial, isAdmin, perm, linePerm, options, nextNo }) {
  const [all, setAll] = useState(initial); // grows / changes as sales are added or edited
  const [form, setForm] = useState(null); // { mode: 'add' } | { mode: 'edit', row }
  const [details, setDetails] = useState(''); // transno whose Sale Details dialog is open
  const [payments, setPayments] = useState(''); // transno whose Payments dialog is open
  const [next, setNext] = useState(nextNo); // the locked number the New Sale form shows
  const [toast, setToast] = useState(null); // { title, message, err }
  const [tab, setTab] = useState('All'); // Figure 23 opens on All; only Admins can change it
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (title, message, err = false) => setToast({ title, message, err });
  const closeForm = () => setForm(null);

  // A saved sale replaces its old row (edit) or joins the list (add); the next locked number moves on.
  function upsert(row) {
    setAll((l) => [...l.filter((x) => x.transno !== row.transno), row].sort(byNo));
    setNext(nextTransNo([row.transno, next]));
  }

  // The Sale Details dialog changed a line: the list shows the new total at once (it is worked out on the server).
  // The balance moves with it: total - paid, in centavos so a floating point error never shows.
  const setTotal = (transno, total) =>
    setAll((l) =>
      l.map((x) => (x.transno === transno ? { ...x, total, balance: (Math.round(total * 100) - Math.round(x.paid * 100)) / 100 } : x))
    );

  // The Payments dialog added a payment: the list shows the new Paid and Balance at once (the server worked them out).
  const setPaid = (transno, summary) =>
    setAll((l) => l.map((x) => (x.transno === transno ? { ...x, total: summary.total, paid: summary.paid, balance: summary.balance } : x)));

  const counts = useMemo(() => countByStatus(all), [all]);

  // A User's rows are already Active-only from the server, so the status filter is skipped for them.
  const rows = useMemo(
    () => filterSales(all, { q, status: isAdmin ? tab : 'All' }),
    [all, q, tab, isAdmin]
  );

  // Everyone with the Sales module can open Payments (Rilaneh's mockup), so the Actions column is always there.
  const showActions = true;
  const cols = 7 + (isAdmin ? 2 : 0) + (showActions ? 1 : 0);

  return (
    <>
      {isAdmin && (
        <section className={styles.cards} aria-label="Sales totals">
          {[
            ['Total records', counts.All, styles.cTotal],
            ['Active', counts.Active, styles.cActive],
            ['Inactive', counts.Inactive, styles.cInactive],
          ].map(([label, n, tone]) => (
            <div key={label} className={`${styles.sc} ${tone}`}>
              <span>{label}</span>
              <strong>{n}</strong>
            </div>
          ))}
        </section>
      )}

      <div className={styles.bar}>
        <div className={styles.filters}>
          {isAdmin && (
            <div className={styles.tabs} role="tablist" aria-label="Filter by status">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  className={tab === t ? styles.on : ''}
                  onClick={() => setTab(t)}
                >
                  {t} ({counts[t]})
                </button>
              ))}
            </div>
          )}

          <input
            type="search"
            className={styles.search}
            placeholder="Search sales..."
            aria-label="Search sales"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {perm.add && (
          <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={() => setForm({ mode: 'add' })}>
            + New Sale
          </button>
        )}
      </div>

      <div className={styles.tw}>
        <table>
          <thead>
            <tr>
              <th>Trans No</th>
              <th>Sales Date</th>
              <th>Customer</th>
              <th>Employee</th>
              <th className={styles.num}>Total</th>
              <th className={styles.num}>Paid</th>
              <th className={styles.num}>Balance</th>
              {isAdmin && <th>Status</th>}
              {isAdmin && <th>Stamp</th>}
              {showActions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const deleted = isAdmin && r.status === 'Inactive';
              return (
                <tr key={r.transno} className={deleted ? styles.deleted : ''}>
                  <td><b>{r.transno}</b></td>
                  <td>{r.salesdate}</td>
                  <td>{customerLabel(r)}</td>
                  <td>{employeeLabel(r)}</td>
                  {/* Calculated from the lines on the server; a deleted sale arrives as 0 */}
                  <td className={styles.num}>{formatTotal(r.total)}</td>
                  {/* Paid and Balance come from Geliz's v_sale_payment_balances; a fully paid sale shows 0 */}
                  <td className={styles.num}>{formatTotal(r.paid)}</td>
                  <td className={styles.num}>{formatTotal(r.balance)}</td>
                  {isAdmin && (
                    <td>
                      <span className={`${styles.pill} ${deleted ? styles.x : ''}`}>{r.status}</span>
                    </td>
                  )}
                  {isAdmin && <td className={styles.stamp}>{r.stamp || '—'}</td>}
                  {showActions && (
                    <td className={styles.ac}>
                      {/* A deleted sale cannot be opened for changes (the server refuses it too) */}
                      {!deleted && perm.details && (
                        <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => setDetails(r.transno)}>
                          Details
                        </button>
                      )}
                      {!deleted && (
                        <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => setPayments(r.transno)}>
                          Payments
                        </button>
                      )}
                      {!deleted && perm.edit && (
                        <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => setForm({ mode: 'edit', row: r })}>
                          Edit
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={cols} className={styles.empty}>
                  {q.trim() ? 'No sales match your search.' : 'No sales yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className={styles.count} role="status" aria-live="polite">
        Showing {rows.length} of {all.length}
      </p>

      {form && (
        <SaleForm
          mode={form.mode}
          row={form.row}
          nextNo={next}
          options={options}
          onClose={closeForm}
          onSaved={upsert}
          notify={notify}
        />
      )}

      {details && (
        <SaleDetailsDialog
          transno={details}
          isAdmin={isAdmin}
          perm={linePerm}
          onClose={() => setDetails('')}
          onTotal={setTotal}
          notify={notify}
        />
      )}

      {payments && (
        <PaymentsDialog
          transno={payments}
          isAdmin={isAdmin}
          onClose={() => setPayments('')}
          onSummary={setPaid}
          notify={notify}
        />
      )}

      {toast && (
        <div className={`${styles.toast} ${toast.err ? styles.err : ''}`} role="status">
          <b>{toast.title}</b>
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}