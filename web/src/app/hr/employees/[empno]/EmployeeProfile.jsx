import Link from 'next/link';
import { formatSalary } from '@/lib/jobhistory/filter';
import { KIND_LABEL } from '@/lib/employees/timeline';
import styles from './profile.module.css';
import { formatStamp } from '@/lib/stamp';

const initials = (e) => `${(e.firstname || '?')[0]}${(e.lastname || '')[0] || ''}`.toUpperCase();

function Field({ label, children, wide }) {
  return (
    <div className={wide ? `${styles.f} ${styles.wide}` : styles.f}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Employee profile (S3-DEV-07): details, current job and department, and a timeline of job changes.
 * Receives only what getProfile() allowed for this viewer, so it never has to decide anything about rights itself:
 *  - no `canViewHistory`  -> a short notice instead of the current job and the timeline
 *  - no `salary` on an entry -> the salary is simply not drawn (S3-DEV-08 decides who gets it)
 *  - Status / Stamp only exist for Admins.
 * Status is about the RECORD (deleted or not). The separation date is about the PERSON leaving the company. Both are
 * shown, separately, so a deleted employee with a separation date (E-004 in Figure 15) reads correctly.
 */
export default function EmployeeProfile({ profile, isAdmin }) {
  const { employee: e, canViewHistory, current, timeline } = profile;
  const deleted = isAdmin && e.status === 'Inactive';
  const fullName = `${e.firstname} ${e.lastname}`.trim();

  return (
    <section className={styles.page} aria-labelledby="ep-name">
      <Link href="/hr" className={styles.back}>
        ← Back to Human Resources
      </Link>

      <header className={styles.head}>
        <span className={styles.avatar} aria-hidden="true">{initials(e)}</span>
        <div className={styles.who}>
          <h2 id="ep-name">{fullName}</h2>
          <p>
            <b>{e.empno}</b>
            {current && (
              <>
                {' · '}
                {current.jobdesc}, {current.deptname}
              </>
            )}
          </p>
        </div>
        <div className={styles.tags}>
          {isAdmin && <span className={`${styles.pill} ${deleted ? styles.x : ''}`}>{e.status}</span>}
          {e.sepdate && <span className={`${styles.pill} ${styles.sep}`}>Left {e.sepdate}</span>}
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.card}>
          <h3>Details</h3>
          <dl className={styles.dl}>
            <Field label="Employee no.">{e.empno}</Field>
            <Field label="Gender">{e.gender || '—'}</Field>
            <Field label="Birth date"><span className={styles.nw}>{e.birthdate || '—'}</span></Field>
            <Field label="Hire date"><span className={styles.nw}>{e.hiredate || '—'}</span></Field>
            <Field label="Separation date">
              <span className={styles.nw}>{e.sepdate || '—'}</span>
              <small>{e.sepdate ? 'The day the person left the company.' : 'No separation date recorded.'}</small>
            </Field>
            {isAdmin && (
              <Field label="Record status">
                {e.status}
                <small>{deleted ? 'The record is deleted. An Admin can restore it from the list.' : 'The record is in use.'}</small>
              </Field>
            )}
            {isAdmin && <Field label="Stamp" wide>{formatStamp(e.stamp)}</Field>}
          </dl>
        </div>

        <div className={styles.card}>
          <h3>Current job</h3>
          {!canViewHistory ? (
            <p className={styles.note}>Job details are hidden for your account. Ask an Admin for the “View Job History” right.</p>
          ) : current ? (
            <dl className={styles.dl}>
              <Field label="Job">{current.jobcode} — {current.jobdesc}</Field>
              <Field label="Department">{current.deptcode} — {current.deptname}</Field>
              <Field label="Since"><span className={styles.nw}>{current.since}</span></Field>
            </dl>
          ) : (
            <p className={styles.note}>No job history yet.</p>
          )}
        </div>
      </div>

      <div className={styles.card}>
        <h3>Job timeline</h3>
        {!canViewHistory ? (
          <p className={styles.note}>The job history is hidden for your account.</p>
        ) : timeline.length === 0 ? (
          <p className={styles.note}>No job history yet.</p>
        ) : (
          <>
            <p className={styles.sub}>Newest first. The top entry is the current job.</p>
            <ol className={styles.tl}>
              {timeline.map((t) => (
                <li key={t.effdate} className={t.current ? styles.now : ''}>
                  <span className={styles.dot} aria-hidden="true" />
                  <div className={styles.entry}>
                    <div className={styles.top}>
                      <b className={styles.nw}>{t.effdate}</b>
                      {t.current && <span className={`${styles.pill} ${styles.cur}`}>Current</span>}
                      <span className={styles.kind}>{KIND_LABEL[t.kind]}</span>
                    </div>
                    <div className={styles.mid}>
                      <span>
                        <span className={styles.part}>{t.jobcode} — {t.jobdesc}</span>
                        <i> · </i>
                        <span className={styles.part}>{t.deptcode} — {t.deptname}</span>
                      </span>
                      {t.salary !== undefined && <b className={styles.sal}>{formatSalary(t.salary)}</b>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
  );
}