import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { whenLabel } from '@/components/admin/format';
import { gate } from '@/components/admin/gate';
import { AREAS, listMembers, type Member } from '@/lib/admin-users';
import { storageReady } from '@/lib/blob-store';

export const dynamic = 'force-dynamic';

const DONE: Record<string, string> = {
  added: 'User added. Send them the admin address and their email. Give them the password yourself.',
  saved: 'Changes saved. They apply from their next click.',
  deleted: 'User deleted. They were signed out.',
  gone: 'That user was already deleted.',
};

/** What someone may open, in a few words: what they can change, then what they can only look at. */
function summary(m: Member): string {
  const named = (level: 'view' | 'edit') => AREAS.filter((a) => m.permissions[a.id] === level).map((a) => a.label);
  const edit = named('edit');
  const view = named('view');
  if (!edit.length && !view.length) return 'No pages';
  return [edit.length && `Edit: ${edit.join(', ')}`, view.length && `View: ${view.join(', ')}`].filter(Boolean).join('. ');
}

/** The owner's list of everyone else who can sign in to the admin. */
export default async function UsersPage({ searchParams }: { searchParams: Promise<Asked> }) {
  const g = await gate('owner');
  if ('page' in g) return g.page;
  const asked = await searchParams;
  const members = await listMembers();
  const done = DONE[one(asked.done)];

  return (
    <AdminShell
      active="users"
      title="Users"
      actions={
        <Link href="/admin/users/new" className="admin-button">
          Add user
        </Link>
      }
    >
      {!storageReady() && <p className="admin-notice">Users cannot be saved yet: this deployment has no Blob storage.</p>}
      {done && (
        <p role="status" className="admin-notice admin-good">
          {done}
        </p>
      )}
      <p className="admin-muted">
        You sign in as the owner, with the admin password, and can do everything. Each user here signs in with their own email and password, and sees only the pages you allow.
      </p>

      {members.length === 0 ? (
        <section className="admin-card admin-blank">
          <h2>No users yet</h2>
          <p className="admin-muted">Add someone, choose the pages they can view or edit, and give them a password.</p>
        </section>
      ) : (
        <section className="admin-card">
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Can open</th>
                  <th scope="col">Status</th>
                  <th scope="col">Added</th>
                  <th scope="col">
                    <span className="admin-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <b>{m.name}</b>
                      <small>{m.email}</small>
                    </td>
                    <td>{summary(m)}</td>
                    <td>
                      <span className="admin-tag" data-status={m.active ? 'open' : undefined}>
                        {m.active ? 'Active' : 'Switched off'}
                      </span>
                    </td>
                    <td className="nowrap">{whenLabel(m.createdAt)}</td>
                    <td className="nowrap">
                      <Link href={`/admin/users/${m.id}`}>Edit</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AdminShell>
  );
}
