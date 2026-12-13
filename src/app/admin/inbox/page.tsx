import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { whenLabel } from '@/components/admin/format';
import { SignIn } from '@/components/admin/SignIn';
import { adminEnabled, isAdmin } from '@/lib/admin';
import { listInbox, type Kind, type Status, type Summary } from '@/lib/inbox';
import { mailReady } from '@/lib/mail';
import { storageReady } from '@/lib/weekly/store';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;
const KINDS: { id: Kind; label: string }[] = [
  { id: 'plan', label: 'Plan requests' },
  { id: 'report', label: 'Help with a report' },
  { id: 'message', label: 'Other messages' },
];
const STATUSES: { id: Status; label: string }[] = [
  { id: 'open', label: 'Needs a reply' },
  { id: 'answered', label: 'Answered' },
];
const DONE: Record<string, string> = {
  answered: 'Marked as answered.',
  deleted: 'Message deleted.',
  gone: 'That message was already deleted.',
};

const about = (m: Summary) => (m.kind === 'plan' ? `Plan: ${m.plan}` : m.kind === 'report' ? 'Help with a report' : 'Message');

/** Everything sent through the contact form. The ones that wait for an answer come first. */
export default async function InboxPage({ searchParams }: { searchParams: Promise<Asked> }) {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) return <SignIn />;

  const asked = await searchParams;
  const q = one(asked.q).trim();
  const kind = KINDS.find((k) => k.id === one(asked.kind))?.id ?? '';
  const status = STATUSES.find((s) => s.id === one(asked.status))?.id ?? '';
  const all = await listInbox();
  const needle = q.toLowerCase();
  const found = all
    .filter((m) => (!kind || m.kind === kind) && (!status || m.status === status) && (!needle || [m.name, m.email, m.plan, m.site, m.preview].some((field) => field.toLowerCase().includes(needle))))
    .sort((a, b) => Number(a.status === 'answered') - Number(b.status === 'answered'));
  const open = all.filter((m) => m.status === 'open');

  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(one(asked.page)) || 1));
  const linkTo = (n: number) => `/admin/inbox?${new URLSearchParams(Object.entries({ q, kind, status, page: String(n) }).filter(([, v]) => v))}`;
  const done = DONE[one(asked.done)];

  return (
    <AdminShell active="inbox" title="Inbox">
      {!storageReady() && <p className="admin-notice">Messages cannot be kept yet: this deployment has no Blob storage.</p>}
      {!(mailReady() && process.env.CONTACT_TO) && (
        <p className="admin-notice">
          <b>You are not emailed about new messages.</b> They are saved here, so check this page. To get an email too, add <code>CONTACT_RESEND_KEY</code>, <code>CONTACT_FROM</code> and <code>CONTACT_TO</code> in Vercel, then
          redeploy.
        </p>
      )}
      {done && (
        <p role="status" className="admin-notice admin-good">
          {done}
        </p>
      )}

      <div className="admin-tiles">
        <Tile label="Need a reply" value={open.length} />
        <Tile label="Plan requests waiting" value={open.filter((m) => m.kind === 'plan').length} />
        <Tile label="Answered" value={all.length - open.length} />
        <Tile label="All messages" value={all.length} />
      </div>

      <form method="get" className="admin-filters">
        <label>
          Search
          <input type="search" name="q" defaultValue={q} placeholder="Name, email or website" />
        </label>
        <label>
          About
          <select name="kind" defaultValue={kind}>
            <option value="">Everything</option>
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Apply</button>
        {(q || kind || status) && (
          <Link href="/admin/inbox" className="admin-clear">
            Clear
          </Link>
        )}
      </form>

      <section className="admin-card admin-flush">
        <div className="admin-card-head">
          <h2>
            {found.length} message{found.length === 1 ? '' : 's'}
          </h2>
        </div>
        {found.length === 0 ? (
          <p className="admin-empty">{all.length ? 'No message matches. Try other filters.' : 'No messages yet. Anything sent through the contact form shows up here.'}</p>
        ) : (
          <ul className="admin-inbox">
            {found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => (
              <li key={m.id}>
                <Link href={`/admin/inbox/${m.id}`} data-open={m.status === 'open' || undefined}>
                  <span className="admin-inbox-who">
                    <b>{m.name}</b>
                    <small>{m.email}</small>
                  </span>
                  <span className="admin-inbox-what">
                    <b>
                      {about(m)}
                      {m.site && `, ${m.site}`}
                    </b>
                    <small>{m.preview}</small>
                  </span>
                  <span className="admin-inbox-when">
                    <small>{whenLabel(m.at)}</small>
                    <i className="admin-tag" data-status={m.status}>
                      {m.status === 'open' ? 'Needs a reply' : 'Answered'}
                    </i>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pages > 1 && (
        <nav aria-label="Pages" className="admin-pages">
          {page > 1 ? <Link href={linkTo(page - 1)}>Previous</Link> : <span />}
          <small>
            Page {page} of {pages}
          </small>
          {page < pages ? <Link href={linkTo(page + 1)}>Next</Link> : <span />}
        </nav>
      )}
    </AdminShell>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="admin-card admin-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
