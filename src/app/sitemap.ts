import type { MetadataRoute } from 'next';
import { AUTHORS } from '@/content/blog';
import { allPosts } from '@/lib/blog/store';

const SITE = 'https://www.procurveux.com';

/** Refreshed when an article is published, and once a day in any case. */
export const revalidate = 86400;

/**
 * `/sitemap.xml`: every public page, so search engines find new articles
 * without waiting to stumble on a link. Built from the blog's own list, so an
 * article published there is listed here too.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await allPosts();
  const newest = posts.map((p) => p.date).sort().at(-1);
  return [
    { url: `${SITE}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE}/about`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/for-agencies`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/contact`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE}/help`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE}/ux-laws`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/accessibility-checklist`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/ux-audit-template`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/color-contrast-checker`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/image-color-picker`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE}/compare/lighthouse`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/compare/clarity`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE}/changelog`, changeFrequency: 'weekly', priority: 0.4 },
    { url: `${SITE}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE}/report/sample`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE}/blog`, lastModified: newest, changeFrequency: 'weekly', priority: 0.8 },
    ...posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: p.date, changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...Object.keys(AUTHORS).map((id) => ({ url: `${SITE}/blog/author/${id}`, changeFrequency: 'monthly' as const, priority: 0.4 })),
  ];
}
