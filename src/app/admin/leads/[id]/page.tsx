import { can } from '@/lib/admin';
import { gate } from '@/components/admin/gate';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { AuditsTable } from '@/components/admin/AuditsTable';
import { one, type Asked } from '@/components/admin/filters';
import { place, whenLabel } from '@/components/admin/format';
import { listInbox } from '@/lib/inbox';
import { INTERESTS, NOTE_MAX, STAGES, leadMail, leadsFrom, listMarks } from '@/lib/leads';
import { SITE } from '@/lib/page-meta';
import { listRuns } from '@/lib/usage';
import { saveLead } from '../actions';

export const dynamic = 'force-dynamic';

const AUDITS_SHOWN = 20;

/** One person: why they look interested, where things stand, and everything they have done. */
export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Asked> }) {
  const g = await gate('leads');
  if ('page' in g) return g.page;
  const editable = can(g.me, 'leads', 'edit');

  const [{ id }, asked] = await Promise.all([params, searchParams]);
  const [runs, inbox, marks] = await Promise.all([listRuns(), listInbox(), listMarks()]);
  const lead = leadsFrom(runs, inbox, marks).find((l) => l.id === id);
  const back = (
    <Link href="/admin/leads" className="admin-link">
      Back to leads
    </Link>
  );
  if (!lead) {
    return (
      <AdminShell active="leads" title="Person not found" actions={back}>
        <p className="admin-muted">Their audits and messages may have been deleted.</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell active="leads" title={lead.name || lead.email} actions={back}>
      {one(asked.saved) === 'yes' && (
        <p role="status" className="admin-notice admin-good">
          Saved.
        </p>
      )}
      {one(asked.saved) === 'no' && (
        <p role="alert" className="admin-notice">
          It could not be saved. Try again in a moment.
        </p>
      )}

      <section className="admin-card admin-message">
        <div className="admin-card-head">
          <h2>{lead.why.join('. ')}</h2>
          <i className="admin-tag" data-interest={lead.interest}>
            {INTERESTS.find((i) => i.id === lead.interest)?.label} interest
          </i>
        </div>
        <dl className="admin-facts">
          <div>
            <dt>Email</dt>
            <dd>{lead.email}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{place(lead.city, lead.country)}</dd>
          </div>
          <div>
            <dt>First seen</dt>
            <dd>{whenLabel(lead.firstSeen)}</dd>
          </div>
          <div>
            <dt>Last active</dt>
            <dd>{whenLabel(lead.lastSeen)}</dd>
          </div>
        </dl>

        {editable ? (
        <form action={saveLead} className="admin-form admin-stage">
          <input type="hidden" name="id" value={lead.id} />
          <label>
            Stage
            <select name="stage" defaultValue={lead.stage}>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Note (optional)
            <input type="text" name="note" defaultValue={lead.note} maxLength={NOTE_MAX} placeholder="For example: sent the Pro invoice" autoComplete="off" />
          </label>
          <div className="admin-form-end wide">
            <button type="submit">Save</button>
            <a href={leadMail(lead, SITE)} className="admin-button quiet">
              Write an email
            </a>
          </div>
        </form>
        ) : (
          <p className="admin-muted">
            Stage: <b>{STAGES.find((s) => s.id === lead.stage)?.label}</b>
            {lead.note && <> · {lead.note}</>}
          </p>
        )}
      </section>

      {lead.messages.length > 0 && (
        <section className="admin-card">
          <h2>Messages</h2>
          <ul className="admin-also">
            {lead.messages.map((m) => (
              <li key={m.id}>
                <Link href={`/admin/inbox/${m.id}`}>{m.kind === 'plan' ? `Plan request: ${m.plan}` : m.kind === 'report' ? 'Help with a report' : 'Message'}</Link>
                <small>
                  {whenLabel(m.at)}, {m.status === 'open' ? 'needs a reply' : 'answered'}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lead.runs.length > 0 && (
        <section className="admin-card admin-flush">
          <div className="admin-card-head">
            <h2>Audits</h2>
            {lead.runs.length > AUDITS_SHOWN && <Link href={`/admin/audits?q=${encodeURIComponent(lead.email)}`}>See all {lead.runs.length}</Link>}
          </div>
          <AuditsTable runs={lead.runs.slice(0, AUDITS_SHOWN)} />
        </section>
      )}
    </AdminShell>
  );
}
