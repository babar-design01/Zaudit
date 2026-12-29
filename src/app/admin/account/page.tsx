import { AdminShell } from '@/components/admin/AdminShell';
import { gate } from '@/components/admin/gate';
import { OwnPasswordForm } from '@/components/admin/OwnPasswordForm';
import { can } from '@/lib/admin';
import { AREAS, PASSWORD_MIN } from '@/lib/admin-users';

export const dynamic = 'force-dynamic';

/** A team member's own page: what they may open, and their password. */
export default async function AccountPage() {
  const g = await gate('signed-in');
  if ('page' in g) return g.page;
  const { me } = g;

  return (
    <AdminShell active="account" title="Your account">
      {me.kind === 'owner' ? (
        <section className="admin-card">
          <p>You are signed in as the owner, with the admin password set in Vercel, so you can open every page. Manage other people from Users.</p>
        </section>
      ) : (
        <>
          <section className="admin-card">
            <h2>{me.name}</h2>
            <p className="admin-muted">{me.email}</p>
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Page</th>
                    <th scope="col">You can</th>
                  </tr>
                </thead>
                <tbody>
                  {AREAS.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{a.label}</th>
                      <td>{can(me, a.id, 'edit') ? 'View and edit' : can(me, a.id) ? 'View' : 'No access'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="admin-muted">Need more? Ask the owner.</p>
          </section>
          <section className="admin-card">
            <h2>Change password</h2>
            <OwnPasswordForm min={PASSWORD_MIN} />
          </section>
        </>
      )}
    </AdminShell>
  );
}
