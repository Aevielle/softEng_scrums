'use client';

import { useRef, useState } from 'react';
import styles from './settings.module.css';

// Same fields and order as the prototype's System Settings screen.
export default function SettingsClient({ initial, demo }) {
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const next = useRef(0);

  function notify(title, message, err = false) {
    const id = ++next.current;
    setToasts((l) => [...l, { id, title, message, err }]);
    setTimeout(() => setToasts((l) => l.filter((t) => t.id !== id)), 5000);
  }

  const toggle = (k) => (e) => setS((v) => ({ ...v, [k]: e.target.checked }));

  async function save() {
    if (demo) return notify('Demo account', 'This account has no user record, so settings cannot be saved.', true);
    setBusy(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return notify(data.title || 'Could not save', data.message || 'Please try again.', true);
      setS(data.settings);
      notify('Settings saved', 'Your changes are in effect.');
    } catch {
      notify('No connection', 'Check your network and try again.', true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className={styles.card} aria-label="System settings">
        <label htmlFor="set-company" className={styles.first}>Company name</label>
        <input
          id="set-company"
          value={s.company}
          maxLength={80}
          onChange={(e) => setS((v) => ({ ...v, company: e.target.value }))}
        />

        <label className={styles.cb}>
          <input type="checkbox" checked={s.reg} onChange={toggle('reg')} /> Allow new registrations
        </label>
        <label className={styles.cb}>
          <input type="checkbox" checked={s.verify} onChange={toggle('verify')} /> Require email code for Admin sign in
        </label>
        <label className={styles.cb}>
          <input type="checkbox" checked={s.fail} onChange={toggle('fail')} /> Demo: make saves fail (shows error messages)
        </label>
        <label className={styles.cb}>
          <input type="checkbox" checked={s.empty} onChange={toggle('empty')} /> Demo: show empty lists
        </label>

        <button type="button" className={styles.save} onClick={save} disabled={busy}>
          {busy ? 'Saving...' : 'Save settings'}
        </button>
      </section>

      <div className={styles.toasts} role="status">
        {toasts.map((t) => (
          <div key={t.id} className={`${styles.toast} ${t.err ? styles.err : ''}`}>
            <b>{t.title}</b>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}
