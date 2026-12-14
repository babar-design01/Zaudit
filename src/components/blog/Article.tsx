import { ArticleFaq } from '@/components/blog/ArticleFaq';
import { ArticleToc } from '@/components/blog/ArticleToc';
import { Byline, Category } from '@/components/blog/BlogCard';
import { BlogCover } from '@/components/blog/BlogCover';
import { headingId, outline, type Block, type Post } from '@/content/blog';
import { safeHref } from '@/lib/blog/article';

const prose = { font: '400 18px/31px var(--font-sans)', color: 'var(--ink-secondary)', textWrap: 'pretty' } as const;
const strong = { fontWeight: 700, color: 'var(--ink)' } as const;

const code = { font: '500 0.86em/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', color: 'var(--ink)', background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: '4px', padding: '1px 5px', whiteSpace: 'nowrap' } as const;
const link = { color: 'var(--accent-fg)', textDecoration: 'underline', textUnderlineOffset: '3px' } as const;

/** Running text, with `[label](/path)` set as a link and `code` in backticks as code. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\)|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, i) => {
        const a = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
        // A link to anything but a web page or an address keeps its words only.
        if (a && !safeHref(a[2])) return a[1];
        // Another site opens in a new tab; the link stays a normal, followed link.
        if (a) return /^https?:\/\//.test(a[2]) ? <a key={i} href={a[2]} target="_blank" rel="noopener" style={link}>{a[1]}</a> : <a key={i} href={a[2]} style={link}>{a[1]}</a>;
        if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return <code key={i} style={code}>{part.slice(1, -1)}</code>;
        return part;
      })}
    </>
  );
}

/** A bold lead-in, then the rest of the sentence. */
const Lead = ({ lead, text }: { lead?: string; text: string }) =>
  lead ? (
    <>
      <strong style={strong}>{lead}</strong> <Inline text={text} />
    </>
  ) : (
    <Inline text={text} />
  );

function Body({ block }: { block: Block }) {
  switch (block.type) {
    case 'answer':
      return (
        <div style={{ padding: '24px 28px', background: '#FFFFFF', border: '1px solid #D6E4FB', borderRadius: '8px', boxShadow: '0 8px 24px rgba(20, 40, 90, 0.06)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ font: '600 11px/16px var(--font-sans)', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-fg)' }}>Short answer</span>
          <p style={{ margin: 0, font: '500 18px/31px var(--font-sans)', color: 'var(--ink)', textWrap: 'pretty' }}>{block.text}</p>
        </div>
      );
    case 'h2':
      return <h2 id={headingId(block.text)} style={{ scrollMarginTop: '104px', margin: '24px 0 0', font: '500 clamp(22px, 2.2vw, 28px)/1.25 var(--font-sans)', letterSpacing: '-0.02em', color: 'var(--ink)', textWrap: 'balance' }}>{block.text}</h2>;
    case 'h3':
      return <h3 style={{ margin: '12px 0 0', font: '700 20px/28px var(--font-sans)', letterSpacing: '-0.015em', color: 'var(--ink)', textWrap: 'balance' }}>{block.text}</h3>;
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul';
      return (
        <List style={{ margin: 0, paddingLeft: '24px', display: 'flex', flexDirection: 'column', gap: '12px', ...prose }}>
          {block.items.map((item, i) => (
            <li key={i} style={{ paddingLeft: '4px' }}>
              {typeof item === 'string' ? <Inline text={item} /> : <Lead {...item} />}
            </li>
          ))}
        </List>
      );
    }
    case 'tip':
      return (
        <p style={{ margin: '8px 0 0', padding: '20px 24px', background: 'var(--blue-tint)', borderLeft: '4px solid var(--blue)', borderRadius: '4px', font: '500 17px/29px var(--font-sans)', color: 'var(--ink)', textWrap: 'pretty' }}>
          <Lead lead={block.label} text={block.text} />
        </p>
      );
    case 'table':
      return (
        <div data-article-table style={{ margin: '8px 0', border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden', background: '#FFFFFF' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', font: '400 15px/24px var(--font-sans)', color: 'var(--ink-secondary)' }}>
            {block.caption && <caption style={{ captionSide: 'bottom', padding: '12px 16px', textAlign: 'left', font: '400 13px/20px var(--font-sans)', color: 'var(--ink-muted)', borderTop: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>{block.caption}</caption>}
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col" style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'bottom', font: '600 13px/20px var(--font-sans)', color: 'var(--ink)', background: 'var(--blue-tint)', borderBottom: '1px solid #D6E4FB' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" data-label={block.head[i]} style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'top', fontWeight: 600, color: 'var(--ink)', borderTop: '1px solid var(--border)' }}>
                        {cell}
                      </th>
                    ) : (
                      <td key={i} data-label={block.head[i]} style={{ padding: '12px 16px', verticalAlign: 'top', borderTop: '1px solid var(--border)' }}>
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'faq':
      return <ArticleFaq items={block.items} />;
    default:
      return (
        <p style={{ margin: 0, ...prose }}>
          <Lead lead={block.lead} text={block.text} />
        </p>
      );
  }
}

/**
 * One article, from its breadcrumb to its call to action: the public page, and
 * the admin's preview of it. `more` says whether "More from the blog" follows.
 */
export function Article({ post, more }: { post: Post; more: boolean }) {
  // Home / Blog / this article. The last is the current page, so it is not a link.
  const crumbs: { name: string; href?: string }[] = [{ name: 'Home', href: '/' }, { name: 'Blog', href: '/blog' }, { name: post.title }];

  return (
    <article>
      {/* header: 960px wide, centred. Layered above the article so the Share menu
          opens over the cover (the site's load-in fade gives every header its own layer). */}
      <header style={{ position: 'relative', zIndex: 2, maxWidth: '960px', margin: '0 auto', padding: '48px clamp(16px, 5.56vw, 80px) 0', boxSizing: 'content-box' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <nav aria-label="Breadcrumb">
            <ol data-breadcrumb style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, font: '500 14px/20px var(--font-sans)' }}>
              {crumbs.map((c, i) => (
                <li key={c.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flexShrink: c.href ? 0 : 1 }}>
                  {i > 0 && (
                    <span aria-hidden="true" style={{ color: 'var(--ink-muted)' }}>
                      /
                    </span>
                  )}
                  {c.href ? (
                    <a href={c.href} style={{ padding: '10px 0', margin: '-10px 0', color: 'var(--accent-fg)', whiteSpace: 'nowrap' }}>
                      {c.name}
                    </a>
                  ) : (
                    <span aria-current="page" style={{ color: 'var(--ink-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.name}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <span style={{ marginTop: '20px', display: 'flex' }}>
            <Category post={post} />
          </span>
          <h1 style={{ margin: 0, font: '500 clamp(32px, 3.6vw, 48px)/1.1 var(--font-sans)', letterSpacing: '-0.035em', textWrap: 'balance' }}>{post.title}</h1>
          <p style={{ margin: 0, font: '400 19px/31px var(--font-sans)', color: 'var(--ink-muted)', textWrap: 'pretty' }}>{post.description}</p>
          {/* author, date and sharing on one ruled row, the line under the header */}
          <div style={{ marginTop: '12px' }}>
            <Byline post={post} />
          </div>
        </div>
      </header>

      {/* contents on the left, the article on the right */}
      <div
        data-article-grid
        // With no "More from the blog" below, the article keeps its own space above the closing section.
        style={{ maxWidth: '960px', margin: '0 auto', padding: `48px clamp(16px, 5.56vw, 80px) ${more ? '0' : 'clamp(72px, 8vw, 112px)'}`, boxSizing: 'content-box', display: 'grid', gridTemplateColumns: '200px minmax(0, 1fr)', gap: 'clamp(32px, 4vw, 56px)', alignItems: 'start' }}
      >
        <aside data-article-aside style={{ position: 'sticky', top: '104px' }}>
          <ArticleToc items={[...outline(post), ...(post.sources.length ? [{ id: 'references', text: 'References' }] : [])]} />
        </aside>
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '40px' }}>
          <div data-article-cover>
            <BlogCover cover={post.cover} art={post.art} eager style={{ aspectRatio: '16 / 10', borderRadius: '8px', border: '1px solid var(--border)' }} />
          </div>
          <div style={{ maxWidth: '860px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {post.body.map((block, i) => (
              <Body key={i} block={block} />
            ))}
            {post.sources.length > 0 && (
              <section aria-labelledby="references" style={{ marginTop: '24px', paddingTop: '28px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h2 id="references" style={{ scrollMarginTop: '104px', margin: 0, font: '700 20px/28px var(--font-sans)', letterSpacing: '-0.015em' }}>
                  References
                </h2>
                <ol style={{ margin: 0, paddingLeft: '22px', display: 'flex', flexDirection: 'column', gap: '10px', font: '400 15px/24px var(--font-sans)', color: 'var(--ink-secondary)' }}>
                  {post.sources.map((src, i) => (
                    <li key={i}>
                      <span style={{ color: 'var(--ink-muted)' }}>{src.publisher}, </span>
                      <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline', padding: '2px 0', color: 'var(--accent-fg)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                        {src.title}
                      </a>
                      {src.note && <span style={{ color: 'var(--ink-muted)' }}>, {src.note}</span>}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {post.cta && (
              <aside aria-labelledby="article-cta" style={{ marginTop: '24px', padding: 'clamp(24px, 3vw, 36px)', display: 'flex', flexDirection: 'column', gap: '14px', background: 'var(--ink)', borderRadius: '8px', boxShadow: '0 12px 32px rgba(20, 40, 90, 0.1)' }}>
                <h2 id="article-cta" style={{ margin: 0, font: '500 clamp(22px, 2.2vw, 26px)/1.25 var(--font-sans)', letterSpacing: '-0.02em', color: '#FFFFFF', textWrap: 'balance' }}>
                  {post.cta.title}
                </h2>
                <p style={{ margin: 0, font: '400 16px/27px var(--font-sans)', color: '#C9CDD4', textWrap: 'pretty' }}>{post.cta.text}</p>
                <a href="/?audit=1" data-cta="primary" style={{ marginTop: '6px', alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', color: 'var(--ink)', font: '600 14px/20px var(--font-sans)', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '16px 24px', borderRadius: '2px' }}>
                  Analyze my website
                </a>
              </aside>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
