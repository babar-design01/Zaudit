import { notFound, redirect } from 'next/navigation';
import { SignIn } from '@/components/admin/SignIn';
import { adminEnabled, isAdmin } from '@/lib/admin';
import { newId } from '@/lib/blog/store';

export const dynamic = 'force-dynamic';

/** Gives a new article its own address from the start, so saving never moves the writer to another page. */
export default async function NewArticle() {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) return <SignIn />;
  redirect(`/admin/blog/${newId()}`);
}
