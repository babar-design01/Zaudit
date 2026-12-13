import { AUTHORS, POSTS, WORD_LIMITS, headingId, wordCount, type AuthorId, type Block, type Cover, type ListItem, type Post } from '@/content/blog';
import { dayKey } from '@/lib/weekly/schedule';

/**
 * The shape every article written in the admin has to have, and the checks it
 * passes before it can go live. Used by the editor and again on the server, so
 * nothing here reads storage.
 */

export const FAQ_HEADING = 'Frequently asked questions';
export const DEFAULT_CTA = {
  title: 'Find out what your own site gets wrong',
  text: 'Run a free ProCurveUX audit. It checks your live page against 100+ UX, design and accessibility criteria and gives you a ranked list of fixes.',
};
/** The glow arrangements a cover can take. The drawing on it comes from `art`. */
const COVERS: Cover[] = ['coverage', 'browser', 'conversion', 'lawsuits', 'wcag22', 'contrast', 'targets', 'layoutshift', 'heuristics', 'zeeframes'];
/** Words that are already pages under /blog. */
const TAKEN = new Set(['author', ...POSTS.map((p) => p.slug)]);
const MAX = { line: 300, text: 4000, blocks: 200, items: 60, columns: 6 } as const;

/** An empty article with the parts every article here has, ready to be filled in. */
export function blankPost(): Post {
  return {
    slug: '',
    title: '',
    description: '',
    category: '',
    date: dayKey(Date.now()),
    tags: [],
    author: Object.keys(AUTHORS)[0] as AuthorId,
    cover: 'coverage',
    body: [
      { type: 'answer', text: '' },
      { type: 'p', text: '' },
      { type: 'h2', text: '' },
      { type: 'p', text: '' },
      { type: 'h2', text: '' },
      { type: 'p', text: '' },
      { type: 'h2', text: FAQ_HEADING },
      { type: 'faq', items: [{ q: '', a: '' }] },
    ],
    sources: [],
    cta: { ...DEFAULT_CTA },
  };
}

/** "Tap target size: 24px or 44pt" gives tap-target-size-24px-or-44pt. */
export function slugFrom(title: string): string {
  const full = title
    .normalize('NFKD')
    .replace(/[̀-ͯ'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return full.length <= 70 ? full : full.slice(0, 71).replace(/-[^-]*$/, '');
}

/* ------------------------------------------------ text with a bold lead-in */

/** How a list item, paragraph or tip is typed: `**Lead-in.** The rest.` */
export const typed = (lead: string | undefined, text: string) => (lead ? `**${lead}** ${text}` : text);

export function splitLead(line: string): { lead?: string; text: string } {
  const match = /^\s*\*\*\s*([^*]+?)\s*\*\*\s*([\s\S]*)$/.exec(line);
  const plain = (s: string) => s.replace(/\*\*/g, '');
  // Bold with nothing after it has no sentence to lead into.
  if (!match || !match[2].trim()) return { text: plain(line) };
  return { lead: match[1], text: plain(match[2]) };
}

export const itemLine = (item: ListItem) => (typeof item === 'string' ? item : typed(item.lead, item.text));
export function lineItem(line: string): ListItem {
  const { lead, text } = splitLead(line);
  return lead ? { lead, text } : text;
}

/** Links may go to a page of ours, a place on the page, another website or an email address. Nothing else. */
export const safeHref = (href: string) => /^(https?:\/\/[^\s/]|\/(?![/\\])|#|mailto:)/i.test(href);

/** Text as it reads, without link or code marks, for the places that show plain text. */
export const plainText = (s: string) => s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\*\*/g, '');

/* ---------------------------------------------------------------- cleaning */

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const line = (v: unknown, max: number = MAX.line) =>
  (typeof v === 'string' ? v : '')
    .replace(/[\u0000-\u001f\u007f\s]+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
/** Unsafe links keep their words and lose the link. */
const text = (v: unknown) => line(v, MAX.text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label, href) => (safeHref(href) ? whole : label));
/** For blocks the page prints as they are. */
const plain = (v: unknown, max: number = MAX.text) => plainText(line(v, max));

function cleanBlock(value: unknown): Block[] {
  const b = obj(value);
  switch (b.type) {
    case 'answer':
      return plain(b.text) ? [{ type: 'answer', text: plain(b.text) }] : [];
    case 'h2':
    case 'h3':
      return plain(b.text, MAX.line) ? [{ type: b.type, text: plain(b.text, MAX.line) }] : [];
    case 'p':
      return text(b.text) ? [{ type: 'p', text: text(b.text), ...(plain(b.lead, MAX.line) ? { lead: plain(b.lead, MAX.line) } : {}) }] : [];
    case 'tip':
      return text(b.text) ? [{ type: 'tip', text: text(b.text), ...(plain(b.label, MAX.line) ? { label: plain(b.label, MAX.line) } : {}) }] : [];
    case 'list': {
      const items = list(b.items)
        .slice(0, MAX.items)
        .flatMap((i): ListItem[] => {
          if (typeof i === 'string') return text(i) ? [text(i)] : [];
          const lead = plain(obj(i).lead, MAX.line);
          const rest = text(obj(i).text);
          return lead && rest ? [{ lead, text: rest }] : lead || rest ? [lead || rest] : [];
        });
      return items.length ? [{ type: 'list', items, ...(b.ordered ? { ordered: true } : {}) }] : [];
    }
    case 'table': {
      const head = list(b.head).slice(0, MAX.columns).map((c) => plain(c, MAX.line));
      const rows = list(b.rows)
        .slice(0, MAX.items)
        .map((r) => head.map((_, i) => plain(list(r)[i])))
        .filter((r) => r.some(Boolean));
      return head.some(Boolean) && rows.length ? [{ type: 'table', caption: plain(b.caption, MAX.line), head, rows }] : [];
    }
    case 'faq': {
      const items = list(b.items)
        .slice(0, MAX.items)
        .map((i) => ({ q: plain(obj(i).q, MAX.line), a: plain(obj(i).a) }))
        .filter((i) => i.q || i.a);
      return items.length ? [{ type: 'faq', items }] : [];
    }
    default:
      return [];
  }
}

const isFaqHeading = (heading: string) => /^(faqs?\b|frequently asked)/i.test(heading);

/** Any object, made into an article: only known fields, only known blocks, nothing empty, nothing unsafe. */
export function cleanPost(value: unknown): Post {
  const p = obj(value);
  const slug = line(p.slug, 80).toLowerCase();
  const body = list(p.body).slice(0, MAX.blocks).flatMap(cleanBlock);
  // The questions' heading goes when there are no questions under it.
  const kept = body.filter((b, i) => b.type !== 'h2' || !isFaqHeading(b.text) || body[i + 1]?.type === 'faq');
  const category = line(p.category, 40);
  const art = obj(p.art);
  const rows = list(art.rows)
    .slice(0, 3)
    .map((r) => ({
      label: line(obj(r).label, 14),
      value: line(obj(r).value, 8),
      share: Math.min(100, Math.max(0, Math.round(Number(obj(r).share) || 0))),
      ...(obj(r).strong ? { strong: true } : {}),
    }))
    .filter((r) => r.label && r.value);
  const cta = { title: line(obj(p.cta).title), text: line(obj(p.cta).text, 600) };
  const author = line(p.author);
  return {
    slug,
    title: line(p.title),
    ...(line(p.seoTitle) ? { seoTitle: line(p.seoTitle) } : {}),
    description: line(p.description, 600),
    category,
    date: /^\d{4}-\d\d-\d\d$/.test(line(p.date)) ? line(p.date) : dayKey(Date.now()),
    tags: [...new Set(list(p.tags).map((t) => line(t, 30).replace(/^#+/, '').trim()).filter(Boolean))].slice(0, 4),
    author: (Object.hasOwn(AUTHORS, author) ? author : Object.keys(AUTHORS)[0]) as AuthorId,
    cover: COVERS[[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % COVERS.length],
    // A headline figure when one was given, or else the article's own sections.
    art: rows.length
      ? { title: line(art.title, 24), chip: line(art.chip, 14), rows }
      : { title: category || 'ProCurveUX', lines: kept.flatMap((b) => (b.type === 'h2' && !isFaqHeading(b.text) ? [b.text.slice(0, 60)] : [])).slice(0, 3) },
    ...(p.featured ? { featured: true } : {}),
    body: kept,
    sources: list(p.sources)
      .slice(0, MAX.items)
      .map((s) => ({ title: line(obj(s).title), publisher: line(obj(s).publisher, 120), url: line(obj(s).url, 600), ...(line(obj(s).note) ? { note: line(obj(s).note) } : {}) }))
      .filter((s) => s.title || s.url),
    ...(cta.title && cta.text ? { cta } : {}),
  };
}

/* ------------------------------------------------------------------ checks */

export type Check = {
  id: string;
  label: string;
  ok: boolean;
  /** Must pass before the article can go live. */
  required: boolean;
  hint: string;
};

const over = (what: string, value: string, limit: number) => {
  const n = wordCount(value);
  return n > limit ? `The ${what} is ${n} words. Cut ${n - limit} to fit the ${limit}-word limit.` : '';
};
const realDate = (iso: string) => !Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) && new Date(`${iso}T00:00:00Z`).toISOString().startsWith(iso);

/** What stands between a cleaned article and going live, in the order a writer would fix it. */
export function checkPost(post: Post, otherSlugs: string[] = []): Check[] {
  const must = (id: string, label: string, ok: boolean, hint: string): Check => ({ id, label, ok, required: true, hint });
  const nice = (id: string, label: string, ok: boolean, hint: string): Check => ({ id, label, ok, required: false, hint });

  const titleOver = over('title', post.title, WORD_LIMITS.title);
  const descriptionOver = over('description', post.description, WORD_LIMITS.description);
  const sections = post.body.flatMap((b) => (b.type === 'h2' ? [b.text] : []));
  const ids = sections.map(headingId);
  const clash = ids.some((id, i) => !id || ids.indexOf(id) !== i);
  const written = sections.filter((s) => !isFaqHeading(s)).length;
  const faqs = post.body.flatMap((b) => (b.type === 'faq' ? b.items : []));
  const badSource = post.sources.some((s) => !s.title || !s.publisher || !/^https?:\/\/[^\s/]+\.\S+$/i.test(s.url));
  const taken = TAKEN.has(post.slug) || otherSlugs.includes(post.slug);

  return [
    must('title', 'Title', !!post.title && !titleOver, titleOver || 'Add a title.'),
    must('description', 'Description', !!post.description && !descriptionOver, descriptionOver || 'Add one or two sentences for the card and search results.'),
    must('category', 'Topic', !!post.category, 'Choose the topic shown above the title.'),
    must('slug', 'Web address', /^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug) && !taken, taken ? 'Another article already uses this address.' : 'Use small letters, numbers and hyphens.'),
    must('date', 'Date', realDate(post.date) && post.date <= dayKey(Date.now()), 'Choose today or an earlier day.'),
    must('answer', 'Short answer first', post.body[0]?.type === 'answer' && post.body.filter((b) => b.type === 'answer').length === 1, 'Start the article with one short answer.'),
    must('sections', 'At least two sections', written >= 2 && !clash, written < 2 ? 'Add section headings. They make the "On this page" list.' : 'Two section headings are the same. Reword one.'),
    faqs.length
      ? must('faq', 'Questions and answers', faqs.every((f) => f.q && f.a), 'Every question needs an answer, and every answer a question.')
      : nice('faq', 'Questions and answers', false, 'Every article here ends with a few. Search engines can show them.'),
    post.sources.length
      ? must('sources', 'References', !badSource, 'Each one needs a title, a publisher and a full link.')
      : nice('sources', 'References', false, 'Your author page says every fact links to its source.'),
    must('cta', 'Call to action', !!post.cta, 'Add a title and a sentence for the box that ends the article.'),
    nice('tags', 'Tags', post.tags.length > 0, 'Two or three, shown as #tags.'),
  ];
}

export const isReady = (checks: Check[]) => checks.every((c) => c.ok || !c.required);
