'use client';

import { useEffect, useState } from 'react';
import { formatTotal } from '@/lib/sales/filter';
import { lineAmount } from '@/lib/salesdetail/filter';
import { validateLineInput } from '@/lib/salesdetail/form';
import styles from './sales.module.css';

// Add Line / Edit Line (wireframe S4-UIX-01, screen 03). Only the product and the quantity are typed. The unit price
// is looked up from the price history on the sales date, shown here as a preview and read again by the server when
// the line is saved. The line total, Status and Stamp are filled in by the system.
export default function LineForm({ mode, row, transno, salesdate, options, prices, taken, onClose, onSaved, notify }) {
  const editing = mode === 'edit';
  const [f, setF] = useState({ prodcode: row?.prodcode ?? '', quantity: row ? String(row.quantity) : '' });
  const [bad, setBad] = useState([]); // field names to highlight
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  // A product can be on a sale once (a deleted line still holds its place), so only free products are offered.
  // Editing keeps the line's own product in the list.
  const free = options.filter((o) => o.value === row?.prodcode || !taken.includes(o.value));
  const noneLeft = !editing && free.length === 0;

  const set = (k) => (e) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    setBad((b) => b.filter((x) => x !== k));
  };

  // Live preview: "10 × ₱13.75 = ₱137.50", or why there is no price.
  const price = f.prodcode ? prices[f.prodcode] : undefined;
  const qty = Number(f.quantity);
  let preview = 'Choose a product and a quantity to see the line total.';
  if (f.prodcode && price === undefined) preview = `No price on or before ${salesdate}. Add one in Price History first.`;
  else if (f.prodcode && Number.isInteger(qty) && qty > 0) preview = `${qty} × ${formatTotal(price)} = ${formatTotal(lineAmount(qty, price))}`;
  else if (f.prodcode) preview = `Unit price on ${salesdate}: ${formatTotal(price)}`;

  async function save() {
    // Same checks as the server, so most mistakes are caught before we call it. Nothing is saved on an error.
    const v = validateLineInput(f);
    if (!v.ok) {
      setBad(v.error.fields);
      return notify(v.error.title, v.error.message, true);
    }

    setBusy(true);
    try {
      const base = `/api/sales/${encodeURIComponent(transno)}/lines`;
      const res = await fetch(editing ? `${base}/${encodeURIComponent(row.prodcode)}` : base, {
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

      onSaved(data);
      notify('Saved', editing ? `Line ${data.line.prodcode} updated.` : `Line ${data.line.prodcode} added to ${transno}.`);
      onClose();
    } catch {
      notify('No connection', 'Check your network and try again.', true);
    } finally {
      setBusy(false);
    }
  }

  const cls = (k) => (bad.includes(k) ? styles.bad : '');

  return (
    <div className={`${styles.overlay} ${styles.top}`} onClick={() => !busy && onClose()}>
      <div className={styles.md} style={{ width: 'min(440px, 100%)' }} role="dialog" aria-modal="true" aria-labelledby="lf-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="lf-title">{editing ? 'Edit line' : 'Add line'} (for {transno})</h3>
        <p className={styles.sub}>Unit price is looked up from Price History on the sales date ({salesdate}). Status and stamp are filled in by the system.</p>

        <label htmlFor="lf-prod">Product</label>
        <select id="lf-prod" className={cls('prodcode')} value={f.prodcode} onChange={set('prodcode')} autoFocus>
          <option value="">{noneLeft ? 'Every product is already on this sale' : 'Select a product'}</option>
          {free.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <label htmlFor="lf-qty">Quantity</label>
        <input id="lf-qty" type="number" min="1" step="1" inputMode="numeric" className={cls('quantity')} value={f.quantity} onChange={set('quantity')} />

        <p className={styles.preview} aria-live="polite">{preview}</p>

        <div className={styles.row}>
          <button type="button" className={styles.btn} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={save} disabled={busy || noneLeft}>
            {busy ? 'Saving...' : 'Save Line'}
          </button>
        </div>
      </div>
    </div>
  );
}
