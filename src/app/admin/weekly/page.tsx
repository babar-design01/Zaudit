import { can } from '@/lib/admin';
import { gate } from '@/components/admin/gate';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { AuditNow } from '@/components/admin/AuditNow';
import { one, type Asked } from '@/components/admin/filters';
import { whenLabel } from '@/components/admin/format';
import { WeeklyForm } from '@/components/admin/WeeklyForm';
import { GOALS } from '@/lib/audit/framework';
import { storageReady } from '@/lib/blob-store';
import { mailReady } from '@/lib/mail';
import { hostOf } from '@/lib/usage';
import { movement } from '@/lib/weekly/email';
import { JOB_HOUR_UTC, WEEKDAYS, ZONE, nextDate } from '@/lib/weekly/schedule';
import { MAX_EMAILS, listSites, listWeeklyRuns, type WeeklyRun, type WeeklySite } from '@/lib/weekly/store';
import { deleteSite, pauseSite } from './actions';

export const dynamic = 'force-dynamic';

const HISTORY = 12;
const SAVED: Record<string, string> = {
  added: 'Website added. Press "Audit now" if you want the first result today.',
  changed: 'Changes saved.',
  removed: 'Website removed. Reports already made still open from their links.',
};

const dateLabel = (key: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'short' }).format(Date.parse(`${key}T00:00:00Z`));
const jobTime = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: 'numeric', hour12: true }).format(Date.UTC(2026, 0, 1, JOB_HOUR_UTC));

/** Websites audited every week, with the result emailed to the people named for each. */
export default async function WeeklyPage({ searchParams }: { searchParams: Promise<Asked> }) {
  const g = await gate('weekly');
  if ('page' in g) return g.page;
  const editable = can(g.me, 'weekly', 'edit');

  const asked = await searchParams;
  const now = Date.now();
  const [sites, runs] = await Promise.all([listSites(), listWeeklyRuns()]);
  const editing = sites.find((s) => s.id === one(asked.edit));
  const saved = SAVED[one(asked.saved)];
  const canEmail = mailReady();
  const scheduled = !!process.env.CRON_SECRET;

  return (
    <AdminShell active="weekly" title="Weekly audits">
      {!storageReady() && <p className="admin-notice">Nothing can be saved yet: this deployment has no Blob storage.</p>}
      {!scheduled && (
        <p className="admin-notice">
          <b>The weekly schedule is off.</b> In Vercel, add an environment variable named <code>CRON_SECRET</code> with any long random text, then redeploy. Until then, only &quot;Audit now&quot; works.
        </p>
      )}
      {!canEmail && (
        <p className="admin-notice">
          <b>Emails are off.</b> Audits still run and are saved here. To send them, add <code>CONTACT_RESEND_KEY</code> and <code>CONTACT_FROM</code> in Vercel, then redeploy.
        </p>
      )}
      {saved && !editing && (
        <p role="status" className="admin-notice admin-good">
          {saved}
        </p>
      )}

      {editable && (
      <section className="admin-card">
        <h2>{editing ? `Edit ${editing.name || hostOf(editing.url)}` : 'Add a website'}</h2>
        <WeeklyForm
          key={editing?.id ?? `new-${sites.length}`}
          id={editing?.id}
          initial={editing && { url: editing.url, name: editing.name, emails: editing.emails.join(', '), goal: editing.goal, day: String(editing.day) }}
          goals={GOALS.map((g) => ({ id: g.id, name: g.name }))}
          days={WEEKDAYS}
          maxEmails={MAX_EMAILS}
        />
      </section>
      )}

      {sites.length === 0 ? (
        <p className="admin-muted">No websites yet. Add one above and it is audited every week, around {jobTime} on the day you choose.</p>
      ) : (
        sites.map((s) => <Site key={s.id} site={s} runs={runs.get(s.id) ?? []} now={now} canEmail={canEmail} scheduled={scheduled} editable={editable} />)
      )}
    </AdminShell>
  );
}

function Site({ site, runs, now, canEmail, scheduled, editable }: { site: WeeklySite; runs: WeeklyRun[]; now: number; canEmail: boolean; scheduled: boolean; editable: boolean }) {
  const good = runs.filter((r) => r.ok);
  const [last, before] = good;
  const next = nextDate(site, runs, now);
  const moved = movement(last?.score ?? null, before?.score);
  const failed = runs[0] && !runs[0].ok ? runs[0] : null;

  return (
    <section className="admin-card admin-site">
      <div className="admin-card-head">
        <h2>{site.name || hostOf(site.url)}</h2>
        <a href={site.url} target="_blank" rel="noopener noreferrer">
          {site.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
        </a>
      </div>

      <dl className="admin-facts">
        <div>
          <dt>Latest score</dt>
          <dd>
            <strong>{last ? last.score : '–'}</strong>
            <small>{last ? `${last.band}${moved ? `, ${moved}` : ''}` : 'Not audited yet'}</small>
          </dd>
        </div>
        <div>
          <dt>Issues</dt>
          <dd>
            <strong>{last ? last.issues : '–'}</strong>
            {last && <small>{last.critical} critical</small>}
          </dd>
        </div>
        <div>
          <dt>Next audit</dt>
          <dd>
            {site.paused ? 'Paused' : !scheduled ? 'Schedule is off' : next && dateLabel(next)}
            {!site.paused && scheduled && <small>Around {jobTime}</small>}
          </dd>
        </div>
        <div>
          <dt>Emailed to</dt>
          <dd>{site.emails.length ? site.emails.map((e) => <span key={e}>{e}</span>) : 'No one. Edit to add an address.'}</dd>
        </div>
      </dl>

      {failed && (
        <p className="admin-error">
          The last audit, {whenLabel(failed.at)}, did not finish: {failed.note}
        </p>
      )}

      {editable && (
      <div className="admin-actions">
        <AuditNow id={site.id} people={site.emails.length} canEmail={canEmail} />
        <div>
          <Link href={`/admin/weekly?edit=${site.id}`} className="admin-button quiet">
            Edit
          </Link>
          <form action={pauseSite}>
            <input type="hidden" name="id" value={site.id} />
            <button type="submit" className="admin-button quiet">
              {site.paused ? 'Resume' : 'Pause'}
            </button>
          </form>
          <details className="admin-confirm">
            <summary className="admin-button quiet">Remove</summary>
            <form action={deleteSite}>
              <p>Remove this website and its history? This cannot be undone.</p>
              <input type="hidden" name="id" value={site.id} />
              <button type="submit" className="admin-button danger">
                Yes, remove
              </button>
            </form>
          </details>
        </div>
      </div>
      )}

      {runs.length > 0 && (
        <details className="admin-history">
          <summary>
            History ({runs.length} audit{runs.length === 1 ? '' : 's'})
          </summary>
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Started by</th>
                  <th scope="col" className="num">Score</th>
                  <th scope="col" className="num">Issues</th>
                  <th scope="col">Email</th>
                  <th scope="col">Report</th>
                </tr>
              </thead>
              <tbody>
                {runs.slice(0, HISTORY).map((r) => (
                  <tr key={r.at}>
                    <td className="nowrap">{whenLabel(r.at)}</td>
                    <td>{r.auto ? 'Schedule' : 'Audit now'}</td>
                    <td className="num">{r.ok ? r.score : 'Failed'}</td>
                    <td className="num">{r.ok ? r.issues : '–'}</td>
                    <td>
                      {r.sent ? `Sent to ${r.sent}` : 'Not sent'}
                      {r.note && <small>{r.note}</small>}
                    </td>
                    <td>{r.report ? <a href={`/report/${encodeURIComponent(r.report)}`}>Open</a> : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
