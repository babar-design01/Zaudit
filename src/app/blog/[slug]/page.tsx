import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Article } from '@/components/blog/Article';
import { BlogCard } from '@/components/blog/BlogCard';
import { ClosingCta } from '@/components/home/ClosingCta';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { authorOf, faqsOf } from '@/content/blog';
import { allPosts } from '@/lib/blog/store';

/** Built ahead of time. An article published since is built on its first visit, and any other address is a 404. */
export const revalidate = 86400;

export async function generateStaticParams() {
  return (await allPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = (await allPosts()).find((p) => p.slug === slug);
  if (!post) return {};
  const title = post.seoTitle ?? `${post.title} | ProCurveUX`;
  // The share picture: a JPG copy of the cover (public/blog/og), as some sites
  // will not show WebP. An admin article draws its cover, so it has no picture.
  const images = post.art ? undefined : [{ url: `/blog/og/${post.cover}.jpg`, width: 1586, height: 992, alt: post.title }];
  return {
    title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title, description: post.description, url: `/blog/${post.slug}`, type: 'article', publishedTime: post.date, siteName: 'ProCurveUX', images },
    twitter: { card: 'summary_large_image', title, description: post.description, images },
  };
}

/** An article can hold `</script>` as text, which must not end the tag it is printed in. */
const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

/** `/blog/<slug>` — one article. */
export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const posts = await allPosts();
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { '@type': 'Person', name: authorOf(post).name, jobTitle: authorOf(post).role, url: `https://www.procurveux.com/blog/author/${post.author}` },
    publisher: { '@type': 'Organization', name: 'ProCurveUX' },
    mainEntityOfPage: `https://www.procurveux.com/blog/${post.slug}`,
    keywords: post.tags.join(', '),
    citation: post.sources.map((s) => s.url),
    articleSection: post.category,
  };

  // Home / Blog / this article. The last is the current page, so it is not a link.
  const crumbs: { name: string; href?: string }[] = [{ name: 'Home', href: '/' }, { name: 'Blog', href: '/blog' }, { name: post.title }];
  const faqs = faqsOf(post);
  const faqSchema = faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      }
    : null;

  const crumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: `https://www.procurveux.com${c.href ?? `/blog/${post.slug}`}`,
    })),
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(crumbSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }} />}
      <SiteNav current="blog" />

      <main id="main">
        <Article post={post} more={others.length > 0} />

        {others.length > 0 && (
          <section>
            <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '96px clamp(16px, 5.56vw, 80px) 112px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
              <h2 style={{ margin: 0, font: '500 clamp(28px, 2.8vw, 36px)/1.1 var(--font-sans)', letterSpacing: '-0.03em' }}>More from the blog</h2>
              <ul data-blog-list style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '48px 24px' }}>
                {others.map((p) => (
                  <li key={p.slug} style={{ display: 'flex' }}>
                    <BlogCard post={p} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <ClosingCta />
      </main>

      <SiteFooter />
    </div>
  );
}
