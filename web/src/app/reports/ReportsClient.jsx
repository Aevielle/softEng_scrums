'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { checkRange, DEFAULT_TOPN, MAX_TOPN } from '@/lib/reports/range';
import styles from './reports.module.css';

/**
 * Reports (Figures 28 to 34): one tab per report the person holds the right for.
 *  - tabs = [{ key, label, ranked }]: already limited on the server to the reports this person may open. Hiding a tab is
 *    only a courtesy; /api/reports/[report] checks the report's right again on every request.
 *  - Switching tab (or choosing another employee in Employee Job History) asks the server for fresh rows.
 *  - Ranking reports (Top Customers, Top Products, Top Sales; S4-DEV-05) have From / To / Top N. They are shared by the
 *    three tabs on purpose, so the same dates can be tried on each one (the "Try it" box in guide section 3.7).
 *    The server checks the inputs again; the check here only saves a trip and shows the message next to the field.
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
  const [employees, setEmployees] = useState(initial?.employees ?? null); // kept so the drop-down survives an error
  const [from, setFrom] = useState(initial?.range?.from ?? '');
  const [to, setTo] = useState(initial?.range?.to ?? '');
  const [topn, setTopn] = useState(String(initial?.range?.topn ?? DEFAULT_TOPN));
  const seq = useRef(0); // a slow answer must never overwrite a newer one
  const stampRef = useRef(null);
  const activeRef = useRef(active);
  const empnoRef = useRef(initial?.empno ?? '');

  const isRanked = !!tabs.find((t) => t.key === active)?.ranked;
  const check = checkRange({ from, to, topn });

  const load = useCallback(async (key, extra = {}) => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams(extra);
      const res = await fetch(`/api/reports/${encodeURIComponent(key)}${qs.size ? `?${qs}` : ''}`, { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (mine !== seq.current) return;
      if (!res.ok) {
        setReport(null);
        setError(data.message || 'Could not load this report. Please try again.');
        return;
      }
      setReport(data.report);
      if (data.report.employees) setEmployees(data.report.employees);
      if (data.report.empno) empnoRef.current = data.report.empno;
    } catch {
      if (mine !== seq.current) return;
      setReport(null);
      setError('No connection. Check your network and try again.');
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  // What to send for a tab: the chosen employee, or the From / To / Top N of the ranking reports.
  const paramsFor = (key) => {
    if (key === 'job-history') return empnoRef.current ? { empno: empnoRef.current } : {};
    if (tabs.find((t) => t.key === key)?.ranked) return { from, to, topn };
    return {};
  };

  function choose(key) {
    if (key === active) return;
    // Opening a ranking tab with inputs that are not valid yet: show the message, do not ask the server.
    const ranked = !!tabs.find((t) => t.key === key)?.ranked;
    activeRef.current = key;
    setActive(key);
    setReport(null);
    if (ranked && !check.ok) {
      setError(null);
      return;
    }
    load(key, paramsFor(key));
  }

  // Changing From / To / Top N reloads the open ranking report (after a short pause while typing, and only when valid).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const key = activeRef.current;
    if (!tabs.find((t) => t.key === key)?.ranked) return;
    const c = checkRange({ from, to, topn });
    if (!c.ok) {
      seq.current++; // an answer still on its way belongs to the old inputs
      setLoading(false);
      setReport(null);
      setError(null);
      return;
    }
    const t = setTimeout(() => load(key, { from, to, topn }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, topn]);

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
    const r = report?.range;
    const span = r && (r.from || r.to) ? ` ${r.from || 'start'} to ${r.to || 'today'}` : '';
    document.title = `${report?.title ?? 'Report'}${who}${span} - ${day}`;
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
  const message = isRanked && !check.ok ? check.message : null;

  const actions = (
    <div className={styles.actions}>
      <button type="button" className={styles.btn} onClick={printReport} disabled={!ready}>
        Print
      </button>
      <button type="button" className={`${styles.btn} ${styles.pri}`} onClick={saveAsPdf} disabled={!ready}>
        Save as PDF
      </button>
    </div>
  );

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
        {!isRanked && actions}
      </div>

      {isRanked && (
        <div className={styles.filters}>
          <label htmlFor="rep-from">From</label>
          <input
            id="rep-from"
            type="date"
            value={from}
            max={to || undefined}
            aria-invalid={check.ok ? undefined : check.field === 'from' || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />
          <label htmlFor="rep-to">To</label>
          <input
            id="rep-to"
            type="date"
            value={to}
            min={from || undefined}
            aria-invalid={check.ok ? undefined : check.field === 'to' || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
          <label htmlFor="rep-n">Top N</label>
          <input
            id="rep-n"
            type="number"
            className={styles.topn}
            inputMode="numeric"
            min={1}
            max={MAX_TOPN}
            step={1}
            value={topn}
            aria-invalid={check.ok ? undefined : check.field === 'topn' || undefined}
            onChange={(e) => setTopn(e.target.value)}
          />
          {actions}
        </div>
      )}

      {message && (
        <p className={styles.problem} role="alert">
          {message}
        </p>
      )}

      {active === 'job-history' && employees && (
        <div className={styles.filters}>
          <label htmlFor="rep-emp">Employee</label>
          <select
            id="rep-emp"
            value={report?.empno ?? empnoRef.current ?? ''}
            disabled={loading}
            onChange={(e) => {
              empnoRef.current = e.target.value;
              load('job-history', { empno: e.target.value });
            }}
          >
            {employees.map((o) => (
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
        {report?.range && (
          <span>
            {report.range.from || report.range.to
              ? `${report.range.from ? `From ${report.range.from}` : 'Up to'}${report.range.to ? ` ${report.range.from ? 'to' : ''} ${report.range.to}` : ' onward'}`
              : 'All dates'}
            {` · Top ${report.range.topn}`}
          </span>
        )}
        <small ref={stampRef} />
      </div>

      {error && (
        <div className={styles.error} role="alert">
          {error}{' '}
          <button
            type="button"
            className={`${styles.btn} ${styles.sm}`}
            onClick={() => load(active, paramsFor(active))}
          >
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
              {report.key === 'job-history'
                ? 'No job history for this employee.'
                : report.range
                  ? 'No sales in this date range.'
                  : 'No records for this report.'}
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
                  <tr key={`${i}-${r[report.columns[1]?.key ?? report.columns[0].key]}`}>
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
