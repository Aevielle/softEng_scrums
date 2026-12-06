'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatTotal } from '@/lib/sales/filter';
import { countByStatus, filterPayments } from '@/lib/payments/filter';
import PaymentForm from './PaymentForm';
import styles from './sales.module.css';
import { formatStamp } from '@/lib/stamp';

const TABS = ['Active', 'Inactive', 'All'];
const byOr = (a, b) => a.paydate.localeCompare(b.paydate) || a.orno.localeCompare(b.orno);

// Payments of one sale (wireframe S4-UIX-02, screen 01, right side). Admins see status tabs, Status and Stamp
// (deleted payments are shaded); Users see Active payments only. Total / Paid / Balance are worked out on the server.
export default function PaymentsDialog({ transno, isAdmin, onClose, onSummary, notify }) {
  const [data, setData] = useState(null); // { sale, deleted, payments, summary, canAdd, nextOr }
  const [loadErr, setLoadErr] = useState('');
  const [tab, setTab] = useState('All');
  const [form, setForm] = useState(false);

  const url = `/api/sales/${encodeURIComponent(transno)}/payments`;

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(url);
        const d = await res.json().catch(() => ({}));
        if (!live) return;
        if (!res.ok) return setLoadErr(d.message || 'Could not load the payments.');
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
      if (e.key === 'Escape' && !form) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form, onClose]);

  // Applies what the server returned: the new payment and the new Total / Paid / Balance.
  function applySaved(res) {
    onSummary?.(transno, res.summary); // the Sales list behind the dialog updates Paid and Balance too
    setData((d) => {
      const payments = res.payment ? [...d.payments.filter((p) => p.orno !== res.payment.orno), res.payment].sort(byOr) : d.payments;
      const used = [...payments.map((p) => p.orno)];
      return { ...d, payments, summary: res.summary, nextOr: bumpOr(d.nextOr, used) };
    });
  }

  const payments = data?.payments ?? [];
  const counts = useMemo(() => countByStatus(payments), [payments]);
  const shown = useMemo(() => filterPayments(payments, isAdmin ? tab : 'All'), [payments, tab, isAdmin]);

  const sale = data?.sale;
  const locked = !!data?.deleted;
  const cols = 3 + (isAdmin ? 2 : 0);
  const s = data?.summary;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={`${styles.md} ${styles.wide}`} role="dialog" aria-modal="true" aria-labelledby="pd-title" onClick={(e) => e.stopPropagation()}>
        <div className={styles.dlgHead}>
          <div>
            <h3 id="pd-title">Payments — {transno}</h3>
            {sale && <p className={styles.sub} style={{ marginTop: 4 }}>{sale.salesdate} · {sale.custno} — {sale.custname}</p>}
          </div>
          <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={onClose} aria-label="Close">Close</button>
        </div>

        {loadErr && <p className={styles.banner}>{loadErr}</p>}
        {!data && !loadErr && <p className={styles.sub}>Loading…</p>}

        {data && (
          <>
            {locked && <p className={styles.banner}>This sale is deleted, so no payment can be added. Restore the sale first.</p>}

            <div className={styles.dlgBar}>
              {isAdmin ? (
                <div className={styles.tabs} role="tablist" aria-label="Filter payments by status">
                  {TABS.map((t) => (
                    <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? styles.on : ''} onClick={() => setTab(t)}>
                      {t} ({counts[t]})
                    </button>
                  ))}
                </div>
              ) : (
                <span />
              )}
              {data.canAdd && (
                <button type="button" className={`${styles.btn} ${styles.pri} ${styles.sm}`} onClick={() => setForm(true)}>
                  + Add Payment
                </button>
              )}
            </div>

            <div className={styles.tw}>
              <table style={{ minWidth: isAdmin ? 560 : 360 }}>
                <thead>
                  <tr>
                    <th>OR No</th>
                    <th>Pay Date</th>
                    <th className={styles.num}>Amount</th>
                    {isAdmin && <th>Status</th>}
                    {isAdmin && <th>Stamp</th>}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => {
                    const deleted = isAdmin && p.status === 'Inactive';
                    return (
                      <tr key={p.orno} className={deleted ? styles.deleted : ''}>
                        <td><b>{p.orno}</b></td>
                        <td>{p.paydate}</td>
                        <td className={styles.num}>{formatTotal(p.amount)}</td>
                        {isAdmin && <td><span className={`${styles.pill} ${deleted ? styles.x : ''}`}>{p.status}</span></td>}
                        {isAdmin && <td className={styles.stamp}>{formatStamp(p.stamp)}</td>}
                      </tr>
                    );
                  })}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan={cols} className={styles.empty}>No payments yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Worked out on the server from the active payments; a deleted sale reads 0 */}
            <p className={styles.dlgTotal}>
              Total {formatTotal(s.total)} · Paid {formatTotal(s.paid)} · Balance {formatTotal(s.balance)}
            </p>
          </>
        )}

        {form && data && (
          <PaymentForm
            transno={transno}
            customer={`${sale.custno} — ${sale.custname}`}
            balance={data.summary.balance}
            nextOr={data.nextOr}
            onClose={() => setForm(false)}
            onSaved={applySaved}
            notify={notify}
          />
        )}
      </div>
    </div>
  );
}

// After a save the suggested number moves on: OR-0003 -> OR-0004 (and never one that is already used).
function bumpOr(current, used) {
  const m = /^(.*?)(\d+)$/.exec(current || '');
  if (!m) return current;
  let n = Number(m[2]);
  const width = m[2].length;
  const taken = new Set(used);
  let next = current;
  while (taken.has(next)) {
    n += 1;
    next = `${m[1]}${String(n).padStart(width, '0')}`;
  }
  return next;
}