'use client';

import { useEffect, useState } from 'react';
import { formatTotal } from '@/lib/sales/filter';
import { validatePaymentInput } from '@/lib/payments/form';
import { toCents } from '@/lib/payments/filter';
import styles from './sales.module.css';

// Add Payment (wireframe S4-UIX-02, screen 01, left side). The sale is fixed (it comes from the dialog you opened it
// from), so a payment can only be added to that sale. Typed: OR No, Pay date, Amount. Status and Stamp are filled in
// by the system. The server runs the same checks again, plus "sale exists", "OR No is unique" and "not more than the balance".
export default function PaymentForm({ transno, customer, balance, nextOr, onClose, onSaved, notify }) {
  const [f, setF] = useState({
    orno: nextOr ?? '',
    // Today in Manila, as YYYY-MM-DD (the same time zone the Stamp uses).
    paydate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }),
    amount: balance > 0 ? balance.toFixed(2) : '',
  });
  const [bad, setBad] = useState([]); // field names to highlight
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setBad((b) => b.filter((x) => x !== k));
  };

  async function save() {
    // Same checks as the server, so most mistakes are caught before we call it. Nothing is saved on an error.
    const v = validatePaymentInput(f);
    if (!v.ok) {
      setBad(v.error.fields);
      return notify(v.error.title, v.error.message, true);
    }
    if (toCents(v.value.amount) > toCents(balance)) {
      setBad(['amount']);
      return notify('Wrong Value', balance > 0 ? `Payment is more than the balance (${formatTotal(balance)}).` : 'This sale is already fully paid.', true);
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/sales/${encodeURIComponent(transno)}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v.value),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.fields) setBad(data.fields);
        notify(data.title || 'Could not save', data.message || 'Please try again.', true);
        return;
      }

      onSaved(data);
      notify('Saved', `Payment ${v.value.orno} added to ${transno}.`);
      onClose();
    } catch {
      notify('No connection', 'Check your network and try again.', true);
    } finally {
      setBusy(false);
    }
  }

  const cls = (k) => (bad.includes(k) ? styles.bad : '');
  const full = balance <= 0;

  return (
    <div className={`${styles.overlay} ${styles.top}`} onClick={() => !busy && onClose()}>
      <div className={styles.md} style={{ width: 'min(440px, 100%)' }} role="dialog" aria-modal="true" aria-labelledby="pf-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="pf-title">Add payment (for {transno})</h3>
        <p className={styles.sub}>Status and stamp are filled in by the system.</p>

        <label htmlFor="pf-ref">Transaction Reference (locked)</label>
        <input id="pf-ref" value={`${transno} — ${customer.split(' — ')[1] ?? customer}`} disabled readOnly />

        <label htmlFor="pf-or">OR No (unique)</label>
        <input id="pf-or" className={cls('orno')} value={f.orno} onChange={set('orno')} maxLength={10} autoFocus />

        <label htmlFor="pf-date">Pay date</label>
        <input id="pf-date" type="date" className={cls('paydate')} value={f.paydate} onChange={set('paydate')} />

        <label htmlFor="pf-amt">Amount (more than 0, up to the balance)</label>
        <input id="pf-amt" type="number" min="0.01" step="0.01" inputMode="decimal" className={cls('amount')} value={f.amount} onChange={set('amount')} />

        <p className={styles.preview} aria-live="polite">
          {full ? 'This sale is already fully paid.' : `Rule: a payment cannot be more than the remaining balance (${formatTotal(balance)}).`}
        </p>

        <div className={styles.row}>
          <button type="button" className={styles.btn} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={save} disabled={busy || full}>
            {busy ? 'Saving...' : 'Save Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}