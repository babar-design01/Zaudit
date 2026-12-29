import { can } from '@/lib/admin';
import { gate } from '@/components/admin/gate';
import Link from 'next/link';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { whenLabel } from '@/components/admin/format';
import { POSTS, formatDate, type Post } from '@/content/blog';
import { storageReady } from '@/lib/blob-store';
import { listArticles } from '@/lib/blog/store';
import { deleteArticle, unpublish } from './actions';

export const dynamic = 'force-dynamic';

const DONE: Record<string, string> = {
  unpublished: 'Taken off the website. It is kept here as a draft.',
  deleted: 'Article deleted.',
  failed: 'That did not work. Try again in a moment.',
};

const About = ({ post }: { post: Post }) => (
  <>
    <td>{post.category || '–'}</td>
    <td className="nowrap">{formatDate(post.date)}</td>
  </>
);

/** Every article: the ones written here, which can be changed, and the ones that came with the website. */
export default async function BlogAdmin({ searchParams }: { searchParams: Promise<Asked> }) {
  const g = await gate('blog');
  if ('page' in g) return g.page;
  const editable = can(g.me, 'blog', 'edit');

  const done = one((await searchParams).done);
  const articles = await listArticles();

  return (
    <AdminShell
      active="blog"
      title="Blog"
      actions={
        // A plain link: following it makes a new article, so it must not be fetched ahead of time.
        editable && (
          <a href="/admin/blog/new" className="admin-button">
            New article
          </a>
        )
      }
    >
      {!storageReady() && <p className="admin-notice">Nothing can be saved yet: this deployment has no Blob storage.</p>}
      {DONE[done] && (
        <p role={done === 'failed' ? 'alert' : 'status'} className={done === 'failed' ? 'admin-notice' : 'admin-notice admin-good'}>
          {DONE[done]}
        </p>
      )}

      <section className="admin-card admin-flush">
        <div className="admin-card-head">
          <h2>Your articles</h2>
          <small>{articles.filter((a) => a.live).length} on the website</small>
        </div>
        {articles.length === 0 ? (
          <p className="admin-empty">No articles yet. Choose New article to upload a file, paste your text or start from the outline.</p>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">Status</th>
                  <th scope="col">Topic</th>
                  <th scope="col">Date</th>
                  <th scope="col">Last saved</th>
                  <th scope="col">
                    <span className="admin-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {articles.map((a) => (
                  <tr key={a.id}>
                    <td className="admin-lead">
                      <Link href={editable ? `/admin/blog/${a.id}` : `/admin/blog/${a.id}/preview`}>{a.post.title || 'Untitled'}</Link>
                      {a.live && <small>/blog/{a.live.post.slug}</small>}
                    </td>
                    <td>
                      <i className="admin-tag" data-status={a.live ? 'open' : undefined}>
                        {a.live ? 'On the website' : 'Draft'}
                      </i>
                      {a.live && a.live.version !== a.version && <small>Has changes you have not published</small>}
                    </td>
                    <About post={a.post} />
                    <td className="nowrap">{whenLabel(a.version)}</td>
                    <td>
                      <div className="admin-row-actions">
                        {a.live && (
                          <a href={`/blog/${a.live.post.slug}`} target="_blank" rel="noopener">
                            View
                          </a>
                        )}
                        {editable && a.live && (
                          <details className="admin-confirm">
                            <summary>Take off website</summary>
                            <form action={unpublish}>
                              <input type="hidden" name="id" value={a.id} />
                              <p>Visitors will get a &quot;not found&quot; page. The article stays here as a draft.</p>
                              <button type="submit" className="admin-button">
                                Take it off
                              </button>
                            </form>
                          </details>
                        )}
                        {editable && (
                        <details className="admin-confirm">
                          <summary>Delete</summary>
                          <form action={deleteArticle}>
                            <input type="hidden" name="id" value={a.id} />
                            <p>{a.live ? 'This removes it from the website and from here.' : 'This removes it from here.'} It cannot be undone.</p>
                            <button type="submit" className="admin-button danger">
                              Delete for good
                            </button>
                          </form>
                        </details>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card admin-flush">
        <div className="admin-card-head">
          <h2>Built into the website</h2>
          <small>{POSTS.length} articles. These are part of the code and cannot be changed here.</small>
        </div>
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Topic</th>
                <th scope="col">Date</th>
              </tr>
            </thead>
            <tbody>
              {POSTS.map((p) => (
                <tr key={p.slug}>
                  <td className="admin-lead">
                    <a href={`/blog/${p.slug}`} target="_blank" rel="noopener">
                      {p.title}
                    </a>
                  </td>
                  <About post={p} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
