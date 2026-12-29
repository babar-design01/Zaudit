import { gate } from '@/components/admin/gate';
import { redirect } from 'next/navigation';
import { newId } from '@/lib/blog/store';

export const dynamic = 'force-dynamic';

/** Gives a new article its own address from the start, so saving never moves the writer to another page. */
export default async function NewArticle() {
  const g = await gate('blog', 'edit');
  if ('page' in g) return g.page;
  redirect(`/admin/blog/${newId()}`);
}
