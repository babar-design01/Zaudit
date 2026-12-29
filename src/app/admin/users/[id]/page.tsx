import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { gate } from '@/components/admin/gate';
import { ResetPasswordForm, UserForm } from '@/components/admin/UserForm';
import { AREAS, PASSWORD_MIN, getMember } from '@/lib/admin-users';
import { removeUser, toggleUser } from '../actions';

export const dynamic = 'force-dynamic';

const DONE: Record<string, string> = {
  password: 'New password set. They were signed out everywhere, so give them the new one.',
  off: 'Switched off. They were signed out and cannot sign in until you switch them on.',
  on: 'Switched on. They can sign in again with their password.',
};

export default async function EditUserPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Asked> }) {
  const g = await gate('owner');
  if ('page' in g) return g.page;
  const [{ id }, asked] = await Promise.all([params, searchParams]);
  const member = await getMember(id);
  if (!member) notFound();
  const done = DONE[one(asked.done)];

  return (
    <AdminShell active="users" title={member.name || member.email}>
      {done && (
        <p role="status" className="admin-notice admin-good">
          {done}
        </p>
      )}
      {!member.active && <p className="admin-notice">This user is switched off and cannot sign in.</p>}

      <section className="admin-card">
        <h2>Details and permissions</h2>
        <UserForm
          id={member.id}
          initial={{ name: member.name, email: member.email, permissions: member.permissions }}
          areas={AREAS.map(({ id, label, editable, what }) => ({ id, label, editable, what }))}
          passwordMin={PASSWORD_MIN}
        />
      </section>

      <section className="admin-card">
        <h2>Password</h2>
        <p className="admin-muted">If they forgot it, set a new one here. This signs them out on every device.</p>
        <ResetPasswordForm id={member.id} passwordMin={PASSWORD_MIN} />
      </section>

      <section className="admin-card">
        <h2>Access</h2>
        <div className="admin-actions">
          <form action={toggleUser}>
            <input type="hidden" name="id" value={member.id} />
            <button type="submit" className="admin-button quiet">
              {member.active ? 'Switch off' : 'Switch on'}
            </button>
          </form>
          <details className="admin-confirm">
            <summary className="admin-button quiet">Delete user</summary>
            <form action={removeUser}>
              <p>Delete {member.name || member.email}? They are signed out and cannot sign in again. This cannot be undone.</p>
              <input type="hidden" name="id" value={member.id} />
              <button type="submit" className="admin-button danger">
                Yes, delete
              </button>
            </form>
          </details>
        </div>
        <p className="admin-muted">Switching off keeps their permissions, so you can let them back in later. Deleting removes them for good.</p>
      </section>
    </AdminShell>
  );
}
