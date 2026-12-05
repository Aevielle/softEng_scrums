'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './reports.module.css';

/**
 * Reports, part 1 (Figures 28 to 33): one tab per report the person holds the right for.
 *  - tabs = [{ key, label }]: already limited on the server to the reports this person may open. Hiding a tab is only
 *    a courtesy; /api/reports/[report] checks the report's right again on every request.
 *  - Switching tab (or choosing another employee in Employee Job History) asks the server for fresh rows.
 *  - Print and Save as PDF both use the browser's print window: the page prints only the report (see the print rules in
 *    globals.css and reports.module.css). "Save as PDF" names the file after the report, then the person picks
 *    "Save as PDF" as the destination.
 */
export default function ReportsClient({ tabs, initial, initialError }) {
  const [active, setActive] = useState(tabs[0]?.key ?? null);
  const [report, setReport] = useState(initial); // what the table shows
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  const [hint, setHint] = useState(false);
  const seq = useRef(0); // a slow answer must never overwrite a newer one
  const stampRef = useRef(null);

  const load = useCallback(async (key, empno) => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const url = `/api/reports/${encodeURIComponent(key)}${empno ? `?empno=${encodeURIComponent(empno)}` : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (mine !== seq.current) return;
      if (!res.ok) {
        setReport(null);
        setError(data.message || 'Could not load this report. Please try again.');
        return;
      }
      setReport(data.report);
    } catch {
      if (mine !== seq.current) return;
      setReport(null);
      setError('No connection. Check your network and try again.');
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  function choose(key) {
    if (key === active) return;
    setActive(key);
    setReport(null);
    load(key);
  }

  // "Printed on ..." is written when the print window opens (button, Ctrl+P or the browser menu), so it is always the real time.
  useEffect(() => {
    const before = () => {
      if (stampRef.current) stampRef.current.textContent = `Printed ${new Date().toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}`;
    };
    window.addEventListener('beforeprint', before);
    return () => window.removeEventListener('beforeprint', before);
  }, []);

  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(false), 7000);
    return () => clearTimeout(t);
  }, [hint]);

  function printReport() {
    window.print();
  }

  // Save as PDF: the print window suggests the page title as the file name, so it is set to "<report> - <date>" for the
  // moment the window is open and put back afterwards.
  function saveAsPdf() {
    const old = document.title;
    const day = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
    const who = report?.key === 'job-history' && report.empno ? ` ${report.empno}` : '';
    document.title = `${report?.title ?? 'Report'}${who} - ${day}`;
    const restore = () => {
      document.title = old;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    setHint(true);
    window.print();
  }

  if (tabs.length === 0) {
    return <div className={styles.empty}>No reports have been granted to you yet. Ask an Admin.</div>;
  }

  const ready = !!report && !loading && !error;

  return (
    <div data-report-print>
      <div className={styles.tabs} role="tablist" aria-label="Reports">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active === t.key}
            className={active === t.key ? styles.on : ''}
            onClick={() => choose(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={styles.bar}>
        <div>
          <h2 className={styles.heading}>{report?.title ?? tabs.find((t) => t.key === active)?.label}</h2>
          {report?.note && <p className={styles.note}>{report.note}</p>}
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={printReport} disabled={!ready}>
            Print
          </button>
          <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={saveAsPdf} disabled={!ready}>
            Save as PDF
          </button>
        </div>
      </div>

      {report?.key === 'job-history' && report.employees && (
        <div className={styles.filters}>
          <label htmlFor="rep-emp">Employee</label>
          <select
            id="rep-emp"
            value={report.empno ?? ''}
            disabled={loading}
            onChange={(e) => load('job-history', e.target.value)}
          >
            {report.employees.map((o) => (
              <option key={o.empno} value={o.empno}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {hint && ready && (
        <p className={styles.hint} role="status">
          In the print window, choose “Save as PDF” as the destination.
        </p>
      )}

      {/* Only shows on paper / in the PDF */}
      <div className={styles.printHead}>
        <b>Hope, Inc. ERP</b>
        <span>{report?.title}</span>
        {report?.key === 'job-history' && report.empno && (
          <span>{report.employees?.find((o) => o.empno === report.empno)?.label}</span>
        )}
        <small ref={stampRef} />
      </div>

      {error && (
        <div className={styles.error} role="alert">
          {error}{' '}
          <button type="button" className={`${styles.btn} ${styles.sm}`} onClick={() => load(active, report?.empno)}>
            Try again
          </button>
        </div>
      )}

      {loading && !error && (
        <div className={styles.empty} role="status">
          Loading…
        </div>
      )}

      {ready && (
        <div className={styles.tw}>
          {report.rows.length === 0 ? (
            <div className={styles.empty}>
              {report.key === 'job-history' ? 'No job history for this employee.' : 'No records for this report.'}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  {report.columns.map((c) => (
                    <th key={c.key} className={c.kind === 'money' ? styles.num : ''}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => (
                  <tr key={`${i}-${r[report.columns[0].key]}`}>
                    {report.columns.map((c) => (
                      <Cell key={c.key} col={c} value={r[c.key]} />
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {ready && report.rows.length > 0 && (
        <p className={styles.count}>
          {report.rows.length} {report.rows.length === 1 ? 'row' : 'rows'}
        </p>
      )}
    </div>
  );
}

function Cell({ col, value }) {
  if (col.kind === 'code') {
    return (
      <td>
        <b>{value}</b>
      </td>
    );
  }
  if (col.kind === 'status') {
    return (
      <td>
        <span className={`${styles.pill} ${value === 'Active' ? '' : styles.sep}`}>{value}</span>
      </td>
    );
  }
  const cls = col.kind === 'date' ? styles.date : col.kind === 'money' ? styles.num : undefined;
  return <td className={cls}>{value}</td>;
}
