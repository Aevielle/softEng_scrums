'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatTotal } from '@/lib/sales/filter';
import { countByStatus, filterLines, productLabel } from '@/lib/salesdetail/filter';
import LineForm from './LineForm';
import styles from './sales.module.css';
import { formatStamp } from '@/lib/stamp';

const TABS = ['Active', 'Inactive', 'All'];
const byCode = (a, b) => a.prodcode.localeCompare(b.prodcode);

// Sale Details (Figures 25 and 26): the lines of one sale. Admins see status tabs, Status and Stamp (deleted lines
// are shaded); Users see Active lines only. Unit price and line total are worked out on the server from the price
// history as of the SALES DATE, so nothing about money is typed here.
export default function SaleDetailsDialog({ transno, isAdmin, perm, onClose, onTotal, notify }) {
  const [data, setData] = useState(null); // { sale, deleted, lines, total, options, prices }
  const [loadErr, setLoadErr] = useState('');
  const [tab, setTab] = useState('All');
  const [form, setForm] = useState(null); // { mode: 'add' } | { mode: 'edit', row }
  const [confirmDel, setConfirmDel] = useState(null); // the line waiting for "Delete line?" confirmation
  const [delErr, setDelErr] = useState(''); // why the server refused, shown inside the confirmation
  const [busy, setBusy] = useState(''); // prodcode of the delete / restore in flight

  const url = `/api/sales/${encodeURIComponent(transno)}/lines`;

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(url);
        const d = await res.json().catch(() => ({}));
        if (!live) return;
        if (!res.ok) return setLoadErr(d.message || 'Could not load this sale.');
        setData(d);
      } catch {
        if (live) setLoadErr('Check your network and try again.');
      }
    })();
    return () => {
      live = false;
    };
  }, [url]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !form && !confirmDel && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form, confirmDel, busy, onClose]);

  // Applies what the server returned: the changed line (or its removal) and the new sale total.
  const apply = useCallback(
    (res, { remove = false } = {}) => {
      setData((d) => {
        const code = res.line?.prodcode;
        let lines = d.lines.filter((l) => l.prodcode !== (res.replaced ?? code));
        // A User's list never keeps a deleted line; an Admin's keeps it (now Inactive, shaded).
        if (res.line && !(remove && !isAdmin)) lines = [...lines, res.line].sort(byCode);
        return { ...d, lines, total: res.total };
      });
      onTotal(transno, res.total);
    },
    [isAdmin, onTotal, transno]
  );

  async function call(path, method) {
    const res = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? '{}' : undefined });
    const d = await res.json().catch(() => ({}));
    return { ok: res.ok, d };
  }

  async function restore(row) {
    if (busy) return;
    setBusy(row.prodcode);
    try {
      const { ok, d } = await call(`${url}/${encodeURIComponent(row.prodcode)}/restore`, 'POST');
      if (!ok) return notify(d.title || 'Could not restore', d.message || 'Please try again.', true);
      apply(d);
      notify('Restored', `Line ${row.prodcode} is active again.`);
    } catch {
      notify('No connection', 'Check your network and try again.', true);
    } finally {
      setBusy('');
    }
  }

  async function doDelete() {
    const row = confirmDel;
    if (!row || busy) return;
    setBusy(row.prodcode);
    setDelErr('');
    try {
      const { ok, d } = await call(`${url}/${encodeURIComponent(row.prodcode)}`, 'DELETE');
      if (!ok) return setDelErr(d.message || 'Could not delete this line.'); // the reason stays in the dialog
      apply(d, { remove: true });
      setConfirmDel(null);
      notify('Deleted', `Line ${row.prodcode} removed from ${transno}.${isAdmin ? ' You can restore it.' : ' An Admin can restore it.'}`);
    } catch {
      setDelErr('Check your network and try again.');
    } finally {
      setBusy('');
    }
  }

  const lines = data?.lines ?? [];
  const counts = useMemo(() => countByStatus(lines), [lines]);
  const shown = useMemo(() => filterLines(lines, isAdmin ? tab : 'All'), [lines, tab, isAdmin]);

  const sale = data?.sale;
  const locked = !!data?.deleted; // a deleted sale cannot change its lines (the server refuses too)
  const showActions = !locked && (perm.edit || perm.del || isAdmin);
  const cols = 4 + (isAdmin ? 2 : 0) + (showActions ? 1 : 0);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={`${styles.md} ${styles.wide}`} role="dialog" aria-modal="true" aria-labelledby="sd-title" onClick={(e) => e.stopPropagation()}>
        <div className={styles.dlgHead}>
          <div>
            <h3 id="sd-title">Sale Details — {transno}</h3>
            {sale && <p className={styles.sub} style={{ marginTop: 4 }}>{sale.salesdate} · {sale.custno} — {sale.custname}</p>}
          </div>
          <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={onClose} aria-label="Close">Close</button>
        </div>

        {loadErr && <p className={styles.banner}>{loadErr}</p>}
        {!data && !loadErr && <p className={styles.sub}>Loading…</p>}

        {data && (
          <>
            {locked && <p className={styles.banner}>This sale is deleted, so its lines are read-only. Restore the sale to change them.</p>}

            <div className={styles.dlgBar}>
              {isAdmin ? (
                <div className={styles.tabs} role="tablist" aria-label="Filter lines by status">
                  {TABS.map((t) => (
                    <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? styles.on : ''} onClick={() => setTab(t)}>
                      {t} ({counts[t]})
                    </button>
                  ))}
                </div>
              ) : (
                <span />
              )}
              {perm.add && !locked && (
                <button type="button" className={`${styles.btn} ${styles.pri} ${styles.sm}`} onClick={() => setForm({ mode: 'add' })}>
                  + Add Line
                </button>
              )}
            </div>

            <div className={styles.tw}>
              <table style={{ minWidth: isAdmin ? 640 : 460 }}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className={styles.num}>Qty</th>
                    <th className={styles.num}>Unit Price</th>
                    <th className={styles.num}>Line Total</th>
                    {isAdmin && <th>Status</th>}
                    {isAdmin && <th>Stamp</th>}
                    {showActions && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const deleted = isAdmin && r.status === 'Inactive';
                    return (
                      <tr key={r.prodcode} className={deleted ? styles.deleted : ''}>
                        <td><b>{r.prodcode}</b> — {r.description}</td>
                        <td className={styles.num}>{r.quantity}</td>
                        <td className={styles.num}>{r.unitprice == null ? '—' : formatTotal(r.unitprice)}</td>
                        <td className={styles.num}>{formatTotal(r.linetotal)}</td>
                        {isAdmin && (
                          <td><span className={`${styles.pill} ${deleted ? styles.x : ''}`}>{r.status}</span></td>
                        )}
                        {isAdmin && <td className={styles.stamp}>{formatStamp(r.stamp)}</td>}
                        {showActions && (
                          <td className={styles.ac}>
                            {deleted ? (
                              <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => restore(r)} disabled={busy === r.prodcode}>
                                {busy === r.prodcode ? 'Restoring...' : 'Restore'}
                              </button>
                            ) : (
                              <>
                                {perm.edit && (
                                  <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => setForm({ mode: 'edit', row: r })}>
                                    Edit
                                  </button>
                                )}
                                {perm.del && (
                                  <button type="button" className={`${styles.btn} ${styles.sm} ${styles.danger}`} onClick={() => { setDelErr(''); setConfirmDel(r); }}>
                                    Delete
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan={cols} className={styles.empty}>No lines yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Sum of the Active lines, worked out on the server; a deleted sale shows 0.00 */}
            <p className={styles.dlgTotal}>Total: {formatTotal(data.total)}</p>
          </>
        )}

        {form && data && (
          <LineForm
            mode={form.mode}
            row={form.row}
            transno={transno}
            salesdate={sale.salesdate}
            options={data.options}
            prices={data.prices}
            taken={lines.map((l) => l.prodcode)}
            onClose={() => setForm(null)}
            onSaved={(res) => apply(res)}
            notify={notify}
          />
        )}

        {confirmDel && (
          <div className={`${styles.overlay} ${styles.top}`} onClick={() => !busy && setConfirmDel(null)}>
            <div className={styles.md} style={{ width: 'min(420px, 100%)' }} role="alertdialog" aria-modal="true" aria-labelledby="dl-title" onClick={(e) => e.stopPropagation()}>
              <h3 id="dl-title">Delete line?</h3>
              <p className={styles.sub}>
                {productLabel(confirmDel)} will be removed from {transno} and stop counting toward the total.
                {isAdmin ? ' It stays in the Inactive list and you can restore it.' : ' An Admin can restore it.'}
              </p>
              {delErr && <p className={styles.banner}>{delErr}</p>}
              <div className={styles.row}>
                <button type="button" className={styles.btn} onClick={() => setConfirmDel(null)} disabled={!!busy}>Cancel</button>
                <button type="button" className={`${styles.btn} ${styles.pri} ${styles.dangerFill}`} onClick={doDelete} disabled={!!busy}>
                  {busy ? 'Deleting...' : 'Delete line'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}