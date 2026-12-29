import { can } from '@/lib/admin';
import { gate } from '@/components/admin/gate';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { whenLabel } from '@/components/admin/format';
import { getMessage, listInbox, replyLink, webLink } from '@/lib/inbox';
import { listRuns } from '@/lib/usage';
import { deleteMessage, setStatus } from '../actions';

export const dynamic = 'force-dynamic';

/** One message in full, with what else this person has sent and audited. */
export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const g = await gate('inbox');
  if ('page' in g) return g.page;
  const editable = can(g.me, 'inbox', 'edit');

  const { id } = await params;
  const message = await getMessage(id);
  if (!message) {
    return (
      <AdminShell active="inbox" title="Message not found">
        <p className="admin-muted">
          It may have been deleted. <Link href="/admin/inbox">Back to the inbox</Link>
        </p>
      </AdminShell>
    );
  }

  const email = message.email.toLowerCase();
  const [inbox, runs] = await Promise.all([listInbox(), listRuns()]);
  const others = inbox.filter((m) => m.id !== id && m.email.toLowerCase() === email);
  const audits = runs.filter((r) => r.email?.toLowerCase() === email).length;
  const website = webLink(message.website);
  const { report } = message;
  const answered = message.status === 'answered';

  return (
    <AdminShell
      active="inbox"
      title={message.plan ? `Plan request: ${message.plan}` : report ? 'Help with a report' : 'Message'}
      actions={
        <Link href="/admin/inbox" className="admin-link">
          Back to the inbox
        </Link>
      }
    >
      <section className="admin-card admin-message">
        <div className="admin-card-head">
          <h2>{message.name}</h2>
          <i className="admin-tag" data-status={message.status}>
            {answered ? 'Answered' : 'Needs a reply'}
          </i>
        </div>

        <dl className="admin-facts">
          <div>
            <dt>Email</dt>
            <dd>{message.email}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{whenLabel(message.at)}</dd>
          </div>
          {message.website && (
            <div>
              <dt>Website</dt>
              <dd>
                {website ? (
                  <a href={website} target="_blank" rel="noopener noreferrer nofollow">
                    {message.website}
                  </a>
                ) : (
                  message.website
                )}
              </dd>
            </div>
          )}
          {report && (
            <div>
              <dt>Report</dt>
              <dd>
                {report.path ? <a href={report.path}>{report.host || 'Open report'}</a> : report.host || 'Unknown'}
                <small>
                  {report.score == null ? 'Not scored' : `${report.score}/100`}
                  {report.issues != null && `, ${report.issues} issue${report.issues === 1 ? '' : 's'}`}
                </small>
              </dd>
            </div>
          )}
          <div>
            <dt>Audits by this person</dt>
            <dd>{audits ? <Link href={`/admin/audits?q=${encodeURIComponent(message.email)}`}>{audits}</Link> : 'None'}</dd>
          </div>
        </dl>

        <p className="admin-message-text">{message.message}</p>

        <div className="admin-actions">
          <div>
            <a href={replyLink(message)} className="admin-button">
              Reply by email
            </a>
            {editable && (
              <form action={setStatus}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="status" value={answered ? 'open' : 'answered'} />
                <button type="submit" className="admin-button quiet">
                  {answered ? 'Move back to needs a reply' : 'Mark as answered'}
                </button>
              </form>
            )}
          </div>
          {editable && (
          <details className="admin-confirm">
            <summary className="admin-button quiet">Delete</summary>
            <form action={deleteMessage}>
              <p>Delete this message for good? This cannot be undone.</p>
              <input type="hidden" name="id" value={id} />
              <button type="submit" className="admin-button danger">
                Yes, delete
              </button>
            </form>
          </details>
          )}
        </div>
        <small>{editable ? 'Reply by email opens your own mail app. Once you have sent it, mark the message as answered here.' : 'You can read messages. Marking them answered or deleting them needs edit permission.'}</small>
      </section>

      {others.length > 0 && (
        <section className="admin-card">
          <h2>Also from this person</h2>
          <ul className="admin-also">
            {others.map((m) => (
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
    </AdminShell>
  );
}
