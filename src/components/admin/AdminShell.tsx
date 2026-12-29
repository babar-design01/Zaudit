import Link from 'next/link';
import type { ReactNode } from 'react';
import { leave } from '@/app/admin/actions';
import { Logo } from '@/components/site/Logo';
import { can, getAdmin } from '@/lib/admin';
import type { Area } from '@/lib/admin-users';
import { waiting } from '@/lib/inbox';

const NAV = [
  { href: '/admin', id: 'overview', label: 'Overview', icon: 'M4 13h6V4H4v9Zm0 7h6v-4H4v4Zm10 0h6v-9h-6v9Zm0-16v4h6V4h-6Z' },
  { href: '/admin/inbox', id: 'inbox', label: 'Inbox', icon: 'M4 13v6h16v-6L17 5H7L4 13Zm0 0h5l1 3h4l1-3h5' },
  { href: '/admin/leads', id: 'leads', label: 'Leads', icon: 'm12 4 2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.6 9 12 4Z' },
  { href: '/admin/audits', id: 'audits', label: 'Audits', icon: 'M5 4h14v16H5V4Zm3 5h8M8 12h8M8 15h5' },
  { href: '/admin/visitors', id: 'visitors', label: 'Visitors', icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6s6 2.7 6 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5c1.8.8 3 2.6 3 5.5' },
  { href: '/admin/map', id: 'map', label: 'Map', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z' },
  { href: '/admin/weekly', id: 'weekly', label: 'Weekly audits', icon: 'M4 6h16v14H4V6Zm0 5h16M8 3v4M16 3v4M9 15.5l2 2 4-4' },
  { href: '/admin/blog', id: 'blog', label: 'Blog', icon: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Zm9.5-13.5 4 4' },
  { href: '/admin/plugin', id: 'plugin', label: 'Figma plugin', icon: 'M9 3h3v6H9a3 3 0 1 1 0-6Zm3 0h3a3 3 0 1 1 0 6h-3V3Zm0 6h3a3 3 0 1 1-3 3V9Zm-3 0h3v6H9a3 3 0 1 1 0-6Zm0 6h3v3a3 3 0 1 1-3-3Z' },
] as const;

const USERS_ICON = 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3.3 2.7-6 6-6 1.4 0 2.7.5 3.7 1.3M17 14v6M14 17h6';

/** The frame every admin page sits in: the side menu, then the page's title and content. */
export async function AdminShell({
  active,
  title,
  actions,
  children,
}: {
  /** The menu item to mark as current, when the page is one of them. */
  active?: (typeof NAV)[number]['id'] | 'users' | 'account';
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const me = await getAdmin();
  // Only what this person may open is offered. Each page checks again for itself.
  const items = NAV.filter((item) => can(me, item.id as Area));
  const unanswered = can(me, 'inbox') ? await waiting() : 0;
  return (
    <div className="admin-app">
      <aside className="admin-side">
        <Link href="/admin" className="admin-brand" aria-label="ProcurveUX admin">
          <Logo height={14} />
          <span>Admin</span>
        </Link>
        <nav aria-label="Admin" className="admin-nav">
          {items.map((item) => (
            <Link key={item.id} href={item.href} aria-current={item.id === active ? 'page' : undefined}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={item.icon} />
              </svg>
              {item.label}
              {item.id === 'inbox' && unanswered > 0 && (
                <span className="admin-badge" aria-label={`${unanswered} waiting for a reply`}>
                  {unanswered}
                </span>
              )}
            </Link>
          ))}
          {me?.kind === 'owner' && (
            <Link href="/admin/users" aria-current={active === 'users' ? 'page' : undefined}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={USERS_ICON} />
              </svg>
              Users
            </Link>
          )}
        </nav>
        <div className="admin-me">
          {me && (
            <p>
              Signed in as <b>{me.name}</b>
              {me.kind === 'member' && (
                <>
                  <br />
                  <Link href="/admin/account" aria-current={active === 'account' ? 'page' : undefined}>
                    Your account
                  </Link>
                </>
              )}
            </p>
          )}
          <form action={leave} className="admin-signout">
            <button type="submit">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="admin-main">
        <div className="admin-head">
          <h1>{title}</h1>
          {actions}
        </div>
        {children}
      </main>
    </div>
  );
}
