import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { BlogEditor } from '@/components/admin/BlogEditor';
import { SignIn } from '@/components/admin/SignIn';
import { POSTS } from '@/content/blog';
import { adminEnabled, isAdmin } from '@/lib/admin';
import { storageReady } from '@/lib/blob-store';
import { blankPost } from '@/lib/blog/article';
import { listArticles, safeId } from '@/lib/blog/store';

export const dynamic = 'force-dynamic';

/** Write or change one article. An id nothing is saved under is a new one. */
export default async function EditArticle({ params }: { params: Promise<{ id: string }> }) {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) return <SignIn />;
  const { id } = await params;
  if (!safeId(id)) notFound();

  const articles = await listArticles();
  const article = articles.find((a) => a.id === id);
  const topics = [...new Set([...POSTS, ...articles.map((a) => a.post)].map((p) => p.category).filter(Boolean))].sort();

  return (
    <AdminShell
      active="blog"
      title={article ? 'Edit article' : 'New article'}
      actions={
        <Link href="/admin/blog" className="admin-link">
          Back to blog
        </Link>
      }
    >
      {!storageReady() && <p className="admin-notice">Nothing can be saved yet: this deployment has no Blob storage.</p>}
      <BlogEditor
        key={id}
        id={id}
        initial={article?.post ?? blankPost()}
        version={article?.version ?? 0}
        liveSlug={article?.live?.post.slug ?? null}
        changed={!!article?.live && article.live.version !== article.version}
        takenSlugs={articles.filter((a) => a.id !== id && a.live).map((a) => a.live!.post.slug)}
        topics={topics}
      />
    </AdminShell>
  );
}
