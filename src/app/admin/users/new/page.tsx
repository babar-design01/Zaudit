import { AdminShell } from '@/components/admin/AdminShell';
import { gate } from '@/components/admin/gate';
import { UserForm } from '@/components/admin/UserForm';
import { AREAS, PASSWORD_MIN } from '@/lib/admin-users';

export const dynamic = 'force-dynamic';

export default async function NewUserPage() {
  const g = await gate('owner');
  if ('page' in g) return g.page;
  return (
    <AdminShell active="users" title="Add user">
      <section className="admin-card">
        <UserForm areas={AREAS.map(({ id, label, editable, what }) => ({ id, label, editable, what }))} passwordMin={PASSWORD_MIN} />
      </section>
    </AdminShell>
  );
}
