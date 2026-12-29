import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { SignIn } from '@/components/admin/SignIn';
import { adminEnabled, can, getAdmin, type Admin } from '@/lib/admin';
import { AREAS, type Area } from '@/lib/admin-users';

/**
 * Every admin page starts here. It answers with the person signed in, or with the
 * page to show instead: the sign-in form, or a note that they have no access.
 *
 *   const g = await gate('inbox');
 *   if ('page' in g) return g.page;
 */
export async function gate(area: Area | 'owner' | 'signed-in', level: 'view' | 'edit' = 'view'): Promise<{ me: Admin } | { page: ReactNode }> {
  if (!adminEnabled()) notFound();
  const me = await getAdmin();
  if (!me) return { page: <SignIn /> };
  const allowed = area === 'signed-in' ? true : area === 'owner' ? me.kind === 'owner' : can(me, area, level);
  if (!allowed) return { page: <NoAccess area={area} level={level} /> };
  return { me };
}

function NoAccess({ area, level }: { area: Area | 'owner' | 'signed-in'; level: 'view' | 'edit' }) {
  const name = area === 'owner' ? 'Users' : (AREAS.find((a) => a.id === area)?.label ?? 'this page');
  return (
    <AdminShell title="No access">
      <section className="admin-card admin-noaccess">
        <h2>You cannot {level === 'edit' ? 'change' : 'open'} {name}</h2>
        <p>{area === 'owner' ? 'Only the owner can manage users.' : `Your account does not have ${level === 'edit' ? 'edit' : 'view'} permission for ${name}. Ask the owner if you need it.`}</p>
      </section>
    </AdminShell>
  );
}
