'use client';

import { useEffect, useState } from 'react';
import { customerLabel, employeeLabel } from '@/lib/sales/filter';
import { validateSaleInput } from '@/lib/sales/form';
import styles from './sales.module.css';

// "Today" in Manila, so the date the form starts on matches the Stamp (which is also written in Manila time).
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });

// New Sale / Edit Sale header (Figure 24). The transaction number, total, Status and Stamp are never typed here:
// the server fills them in, so the number is shown but cannot be edited. Customer and Employee are drop-downs
// filled from the CUSTOMER and EMPLOYEE tables, so a customer that does not exist cannot even be typed.
export default function SaleForm({ mode, row, nextNo, options, onClose, onSaved, notify }) {
  const editing = mode === 'edit';
  const [f, setF] = useState({
    salesdate: row?.salesdate ?? today(),
    custno: row?.custno ?? '',
    empno: row?.empno ?? '',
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

  // Editing keeps the sale's own customer / employee in the list even if they were deleted since.
  const customers = [...options.customers];
  if (editing && row.custno && !customers.some((o) => o.value === row.custno)) {
    customers.unshift({ value: row.custno, label: `${customerLabel(row)} (inactive)` });
  }
  const employees = [...options.employees];
  if (editing && row.empno && !employees.some((o) => o.value === row.empno)) {
    employees.unshift({ value: row.empno, label: `${employeeLabel(row)} (inactive)` });
  }

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setBad((b) => b.filter((x) => x !== k));
  };

  async function save() {
    // Same checks as the server, so most mistakes are caught before we call it. Nothing is saved on an error.
    const v = validateSaleInput(f);
    if (!v.ok) {
      setBad(v.error.fields);
      return notify(v.error.title, v.error.message, true);
    }

    setBusy(true);
    try {
      const res = await fetch(editing ? `/api/sales/${encodeURIComponent(row.transno)}` : '/api/sales', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v.value),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.fields) setBad(data.fields);
        notify(data.title || 'Could not save', data.message || 'Please try again.', true);
        return;
      }

      onSaved(data.sale);
      notify('Saved', editing ? `Sale ${data.sale.transno} updated.` : `Sale ${data.sale.transno} added.`);
      onClose();
    } catch {
      notify('No connection', 'Check your network and try again.', true);
    } finally {
      setBusy(false);
    }
  }

  const cls = (k) => (bad.includes(k) ? styles.bad : '');

  return (
    <div className={styles.overlay} onClick={() => !busy && onClose()}>
      <div className={styles.md} role="dialog" aria-modal="true" aria-labelledby="sf-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="sf-title">{editing ? 'Edit Sale' : 'New Sale'}</h3>
        <p className={styles.sub}>Transaction header. Number, total, status and stamp are filled in by the system.</p>

        <label htmlFor="sf-no">Transaction No.</label>
        <input id="sf-no" disabled value={editing ? row.transno : nextNo || 'Assigned when you save'} />

        <label htmlFor="sf-date">Sales Date</label>
        <input id="sf-date" type="date" className={cls('salesdate')} value={f.salesdate} onChange={set('salesdate')} autoFocus />

        <label htmlFor="sf-cust">Customer</label>
        <select id="sf-cust" className={cls('custno')} value={f.custno} onChange={set('custno')}>
          <option value="">Select a customer</option>
          {customers.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <label htmlFor="sf-emp">Employee (Salesperson)</label>
        <select id="sf-emp" className={cls('empno')} value={f.empno} onChange={set('empno')}>
          <option value="">Select a salesperson</option>
          {employees.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <div className={styles.row}>
          <button type="button" className={styles.btn} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Save Sale'}
          </button>
        </div>
      </div>
    </div>
  );
}
