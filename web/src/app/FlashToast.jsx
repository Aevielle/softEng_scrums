'use client';

import { useEffect, useState } from 'react';
import styles from './flash.module.css';

const FLASH = 'hope-flash'; // one-shot message shown on the next page (e.g. "Signed out")
const WELCOMED = 'hope-welcomed'; // set once the "Signed in" toast was shown for this login

/** Call right after a successful logout, just before redirecting to the landing page. */
export function markSignedOut() {
  try {
    sessionStorage.setItem(FLASH, JSON.stringify({ title: 'Signed out' }));
    sessionStorage.removeItem(WELCOMED);
  } catch {}
}

/**
 * Call when a login succeeds, just before going to the dashboard. It throws away any old "Signed out" message
 * and lets the dashboard show "Signed in / Welcome, <name>" once for this login.
 */
export function markSignedIn() {
  try {
    sessionStorage.removeItem(FLASH);
    sessionStorage.removeItem(WELCOMED);
  } catch {}
}

/**
 * Top-right toast, same look on the landing page and the dashboard.
 *  - Landing page: <FlashToast />  -> shows "Signed out" after a logout (the landing page must render it).
 *  - Dashboard:    <FlashToast welcome={{ title: 'Signed in', message: 'Welcome, Marie' }} />
 *                  -> shows once per login.
 */
export default function FlashToast({ welcome }) {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let next = null;
    try {
      const raw = sessionStorage.getItem(FLASH);
      if (welcome) {
        // The dashboard only opens while someone is signed in, so an old "Signed out" message that was never
        // shown (it is consumed on the landing page) is stale here: drop it and welcome the person instead.
        if (raw) sessionStorage.removeItem(FLASH);
        if (!sessionStorage.getItem(WELCOMED)) {
          sessionStorage.setItem(WELCOMED, '1');
          next = welcome;
        }
      } else if (raw) {
        sessionStorage.removeItem(FLASH);
        next = JSON.parse(raw);
      }
    } catch {}
    if (next) setToast(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6500);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;

  return (
    <div className={styles.toast} role="status">
      <b>{toast.title}</b>
      {toast.message && <i>{toast.message}</i>}
    </div>
  );
}