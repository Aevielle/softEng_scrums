'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIT_ACTIONS, AUDIT_MODULES, checkFilters, EMPTY_FILTERS, PAGE_SIZE } from '@/lib/audit/filters';
import styles from './audit.module.css';

/**
 * Audit log viewer (Screen 05 of S4-UIX-03): Timestamp, User (Role), Action, Module, Record ID, Audit Details.
 * Filters: Module, Action, User, From, To and a search box, plus Reset. Every change goes to /api/audit-log,
 * which only answers the Superadmin; this page is read-only. Hiding the page from others is done on the server.
 *  - users = [{ id, label }] for the User drop-down.
 */
export default function AuditClient({ initial, initialError, users }) {
  const [f, setF] = useState(initial?.filters ?? EMPTY_FILTERS);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const seq = useRef(0); // a slow answer must never overwrite a newer one

  const check = checkFilters({ ...f, page: String(f.page) });

  const load = useCallback(async (next) => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(next)) if (v !== '' && v != null && !(k === 'page' && v === 1)) qs.set(k, String(v));
      const res = await fetch(`/api/audit-log${qs.size ? `?${qs}` : ''}`, { cache: 'no-store' });
      const body = await res.json().catch(() => ({}));
      if (mine !== seq.current) return;
      if (!res.ok) {
        setData(null);
        setError(body.message || 'Could not load the audit log. Please try again.');
        return;
      }
      setData(body.audit);
    } catch {
      if (mine !== seq.current) return;
      setData(null);
      setError('No connection. Check your network and try again.');
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  // Any filter change goes back to page 1. Typing in the search box waits a moment; the other filters do not.
  const first = useRef(true);
  const lastQ = useRef(f.q);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const c = checkFilters({ ...f, page: String(f.page) });
    if (!c.ok) {
      seq.current++; // an answer still on its way belongs to the old filters
      setLoading(false);
      return;
    }
    const typing = lastQ.current !== f.q;
    lastQ.current = f.q;
    const t = setTimeout(() => load(c.value), typing ? 350 : 0);
    return () => clearTimeout(t);
  }, [f, load]);

  const set = (patch) => setF((old) => ({ ...old, ...patch, page: 1 }));
  const goto = (page) => setF((old) => ({ ...old, page }));
  const reset = () => setF(EMPTY_FILTERS);
  const filtered = JSON.stringify({ ...f, page: 1 }) !== JSON.stringify(EMPTY_FILTERS);
  const problem = !check.ok && check.field !== 'page' ? check.message : null;

  const rows = data?.rows ?? [];
  const from = data && data.total ? (data.page - 1) * PAGE_SIZE + 1 : 0;

  return (
    <div>
      <div className={styles.filters} role="search" aria-label="Audit log filters">
        <div className={styles.fld}>
          <label htmlFor="al-module">Module</label>
          <select id="al-module" value={f.module} onChange={(e) => set({ module: e.target.value })}>
            <option value="">All Modules</option>
            {AUDIT_MODULES.map((m) => (
              <option key={m.table} value={m.table}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.fld}>
          <label htmlFor="al-action">Action</label>
          <select id="al-action" value={f.action} onChange={(e) => set({ action: e.target.value })}>
            <option value="">All Actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.fld}>
          <label htmlFor="al-user">User</label>
          <select id="al-user" value={f.user} onChange={(e) => set({ user: e.target.value })}>
            <option value="">All Users</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.fld}>
          <label htmlFor="al-from">From</label>
          <input
            id="al-from"
            type="date"
            value={f.from}
            max={f.to || undefined}
            aria-invalid={check.ok ? undefined : check.field === 'from' || undefined}
            onChange={(e) => set({ from: e.target.value })}
          />
        </div>
        <div className={styles.fld}>
          <label htmlFor="al-to">To</label>
          <input
            id="al-to"
            type="date"
            value={f.to}
            min={f.from || undefined}
            aria-invalid={check.ok ? undefined : check.field === 'to' || undefined}
            onChange={(e) => set({ to: e.target.value })}
          />
        </div>
        <div className={`${styles.fld} ${styles.grow}`}>
          <label htmlFor="al-q">Search</label>
          <input
            id="al-q"
            type="search"
            placeholder="Search record / detail…"
            value={f.q}
            maxLength={80}
            onChange={(e) => set({ q: e.target.value })}
          />
        </div>
        <button type="button" className={styles.btn} onClick={reset} disabled={!filtered}>
          Reset
        </button>
      </div>

      {problem && (
        <p className={styles.problem} role="alert">
          {problem}
        </p>
      )}

      {error && (
        <div className={styles.error} role="alert">
          {error}{' '}
          <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => check.ok && load(check.value)}>
            Try again
          </button>
        </div>
      )}

      {loading && !error && (
        <div className={styles.empty} role="status">
          Loading…
        </div>
      )}

      {data && !loading && !error && (
        <>
          <div className={styles.tw}>
            {rows.length === 0 ? (
              <div className={styles.empty}>
                {filtered ? 'No audit entries match these filters.' : 'The audit log is empty. Changes made in the system will show up here.'}
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>User (Role)</th>
                    <th>Action</th>
                    <th>Module</th>
                    <th>Record ID</th>
                    <th>Audit Details / Stamp Summary</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className={styles.date}>{r.at}</td>
                      <td>
                        {r.who}
                        {r.role && <span className={styles.role}> ({r.role})</span>}
                      </td>
                      <td>
                        <span className={`${styles.act} ${styles[`a${r.action}`] ?? ''}`}>{r.action}</span>
                      </td>
                      <td>{r.module}</td>
                      <td className={styles.rec}>{r.record}</td>
                      <td className={styles.det}>{r.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {data.total > 0 && (
            <div className={styles.pager}>
              <span>
                Showing {from}–{from + rows.length - 1} of {data.total}
              </span>
              <span className={styles.pbtns}>
                <button type="button" className={`${styles.btn} ${styles.sm}`} disabled={data.page <= 1} onClick={() => goto(data.page - 1)}>
                  Previous
                </button>
                <span>
                  Page {data.page} of {data.pages}
                </span>
                <button type="button" className={`${styles.btn} ${styles.sm}`} disabled={data.page >= data.pages} onClick={() => goto(data.page + 1)}>
                  Next
                </button>
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
