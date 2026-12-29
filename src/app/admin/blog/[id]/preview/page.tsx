import { can } from '@/lib/admin';
import { gate } from '@/components/admin/gate';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Article } from '@/components/blog/Article';
import { BlogTile } from '@/components/blog/BlogCard';
import { SiteNav } from '@/components/site/SiteNav';
import { getArticle } from '@/lib/blog/store';

export const dynamic = 'force-dynamic';

/** The last saved version, drawn by the same component as the public page. */
export default async function PreviewArticle({ params }: { params: Promise<{ id: string }> }) {
  const g = await gate('blog');
  if ('page' in g) return g.page;
  const editable = can(g.me, 'blog', 'edit');
  const { id } = await params;
  const article = await getArticle(id);
  if (!article) notFound();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <p className="admin-preview">
        <span>Preview. Only people signed in to the admin can see this page.</span>
        <Link href={editable ? `/admin/blog/${id}` : '/admin/blog'}>{editable ? 'Back to editing' : 'Back to Blog'}</Link>
      </p>
      <SiteNav current="blog" />
      <main id="main">
        <Article post={article.post} more />
        <section aria-labelledby="preview-card" style={{ maxWidth: '960px', margin: '0 auto', padding: '96px clamp(16px, 5.56vw, 80px) 112px', boxSizing: 'content-box', display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <h2 id="preview-card" style={{ margin: 0, font: '500 clamp(24px, 2.4vw, 30px)/1.15 var(--font-sans)', letterSpacing: '-0.025em' }}>
            Its card on the blog page
          </h2>
          {/* The card's own link would open the public page, which may not exist yet. */}
          <div inert style={{ maxWidth: '410px', display: 'flex' }}>
            <BlogTile post={article.post} />
          </div>
        </section>
      </main>
    </div>
  );
}
