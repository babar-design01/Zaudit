import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { whenLabel } from '@/components/admin/format';
import { SignIn } from '@/components/admin/SignIn';
import { Tile } from '@/components/admin/Tile';
import { adminEnabled, isAdmin } from '@/lib/admin';
import { listInbox } from '@/lib/inbox';
import { INTERESTS, STAGES, filterLeads, leadsFrom, listMarks, readLeadFilters } from '@/lib/leads';
import { hostOf, listRuns } from '@/lib/usage';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

/** Everyone who left an email, the most interested first, with where things stand with each. */
export default async function LeadsPage({ searchParams }: { searchParams: Promise<Asked> }) {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) return <SignIn />;

  const asked = await searchParams;
  const filters = readLeadFilters((name) => one(asked[name]));
  const [runs, inbox, marks] = await Promise.all([listRuns(), listInbox(), listMarks()]);
  const all = leadsFrom(runs, inbox, marks);
  const leads = filterLeads(all, filters);

  const pages = Math.max(1, Math.ceil(leads.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number(one(asked.page)) || 1));
  const query = (extra: Record<string, string>) => `?${new URLSearchParams(Object.entries({ ...filters, ...extra }).filter(([, v]) => v))}`;
  const inStage = (stage: string) => all.filter((l) => l.stage === stage).length;

  return (
    <AdminShell active="leads" title="Leads" actions={<a href={`/admin/export${query({ view: 'leads' })}`} className="admin-link">Download CSV</a>}>
      <div className="admin-tiles">
        <Tile label="High interest, not contacted" value={all.filter((l) => l.interest === 'high' && l.stage === 'new').length} note="Start here" />
        <Tile label="New" value={inStage('new')} />
        <Tile label="Contacted" value={inStage('contacted')} />
        <Tile label="Customers" value={inStage('customer')} />
      </div>

      <form method="get" className="admin-filters">
        <label>
          Search
          <input type="search" name="q" defaultValue={filters.q} placeholder="Name, email, website, country or note" />
        </label>
        <label>
          Interest
          <select name="interest" defaultValue={filters.interest}>
            <option value="">Any</option>
            {INTERESTS.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Stage
          <select name="stage" defaultValue={filters.stage}>
            <option value="">New and contacted</option>
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            <option value="all">Everyone</option>
          </select>
        </label>
        <button type="submit">Apply</button>
        {(filters.q || filters.interest || filters.stage) && (
          <Link href="/admin/leads" className="admin-clear">
            Clear
          </Link>
        )}
      </form>

      <section className="admin-card admin-flush">
        <div className="admin-card-head">
          <h2>
            {leads.length} {leads.length === 1 ? 'person' : 'people'}
          </h2>
          <small>They agreed to be contacted about their results, not to newsletters. Emails are as typed, and are not verified.</small>
        </div>
        {leads.length === 0 ? (
          <p className="admin-empty">{all.length ? 'No one matches. Try other filters.' : 'No one yet. People show up here once they run an audit or send a message.'}</p>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Who</th>
                  <th scope="col">Interest</th>
                  <th scope="col">Latest audit</th>
                  <th scope="col">Country</th>
                  <th scope="col">Last active</th>
                  <th scope="col">Stage</th>
                </tr>
              </thead>
              <tbody>
                {leads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((l) => (
                  <tr key={l.id}>
                    <td className="admin-lead">
                      <Link href={`/admin/leads/${l.id}`}>{l.name || l.email}</Link>
                      {l.name && <small>{l.email}</small>}
                    </td>
                    <td>
                      <i className="admin-tag" data-interest={l.interest}>
                        {INTERESTS.find((i) => i.id === l.interest)?.label}
                      </i>
                      <small>{l.why.join('. ')}</small>
                    </td>
                    <td>
                      {l.latest ? hostOf(l.latest.url) : '–'}
                      {l.latest && <small>{l.latest.overall}/100</small>}
                    </td>
                    <td>{l.country ?? '–'}</td>
                    <td className="nowrap">{whenLabel(l.lastSeen)}</td>
                    <td>
                      <span className="nowrap">{STAGES.find((s) => s.id === l.stage)?.label}</span>
                      {l.note && <small>{l.note}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {pages > 1 && (
        <nav aria-label="Pages" className="admin-pages">
          {page > 1 ? <Link href={`/admin/leads${query({ page: String(page - 1) })}`}>Previous</Link> : <span />}
          <small>
            Page {page} of {pages}
          </small>
          {page < pages ? <Link href={`/admin/leads${query({ page: String(page + 1) })}`}>Next</Link> : <span />}
        </nav>
      )}
    </AdminShell>
  );
}
