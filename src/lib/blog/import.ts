import type { Block, Post, Source } from '@/content/blog';
import { FAQ_HEADING, lineItem, plainText, safeHref, slugFrom, splitLead } from './article';

/**
 * Turns a written article into the blocks the blog is made of. Runs in the
 * editor, in the browser: the file itself is never uploaded, only the article
 * that comes out of it, once someone saves.
 *
 * Every format becomes HTML first (Word through mammoth, Markdown through
 * marked, a paste as it is), so there is one set of rules for all of them. The
 * HTML is only ever read as a document nobody sees; none of it reaches a page.
 */

/** `found` holds only what the file had, so the editor keeps its defaults for the rest. */
export type Imported = { found: Partial<Post>; notes: string[] };

type Piece =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'text'; text: string; quote?: boolean }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'table'; caption: string; rows: string[][] };

const BLOCKS = 'p,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,pre,div,section,article,main,figure';
const squash = (s: string) => s.replace(/[\s ]+/g, ' ').trim();
const bare = (s: string) => squash(plainText(s));

/** Google Docs sends every link through its own address. Links to our own site become short. */
function hrefOf(a: Element): string {
  let href = (a.getAttribute('href') ?? '').trim();
  try {
    const url = new URL(href);
    if (/(^|\.)google\.com$/.test(url.hostname) && url.pathname === '/url') href = url.searchParams.get('q') ?? href;
    const real = new URL(href);
    if (/^(www\.)?procurveux\.com$/.test(real.hostname)) return real.pathname + real.search + real.hash;
  } catch {
    // A path, or not an address at all: judged below.
  }
  // The blog's own marks cannot hold these characters.
  return href.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
}

const isBold = (el: Element) => /^(STRONG|B)$/.test(el.tagName) ? !/font-weight:\s*(normal|400)/i.test(el.getAttribute('style') ?? '') : /font-weight:\s*(bold|[6-9]00)/i.test(el.getAttribute('style') ?? '');

/** An element's text with links, code and bold in the blog's own marks. Nested lists are left to their own pass. */
function inline(node: Node): string {
  let out = '';
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      out += child.nodeValue ?? '';
      continue;
    }
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    if (/^(UL|OL|TABLE|SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName)) continue;
    if (el.tagName === 'BR') {
      out += '\n';
    } else if (el.tagName === 'A') {
      const label = squash(plainText(inline(el))).replace(/[[\]]/g, '');
      const href = hrefOf(el);
      out += label && safeHref(href) ? `[${label}](${href})` : label;
    } else if (el.tagName === 'CODE') {
      const code = squash(el.textContent ?? '').replace(/`/g, '');
      out += code ? `\`${code}\`` : '';
    } else {
      const inner = inline(el);
      const words = inner.trim();
      out += words && isBold(el) && !words.includes('**') ? `${/^\s/.test(inner) ? ' ' : ''}**${words}**${/\s$/.test(inner) ? ' ' : ''}` : inner;
    }
  }
  // Word splits one bold phrase into several runs.
  return out.replace(/\*\*(\s*)\*\*/g, '$1');
}

function listItems(listEl: Element): string[] {
  return [...listEl.children].flatMap((li) => {
    if (/^(UL|OL)$/.test(li.tagName)) return listItems(li);
    const own = squash(inline(li));
    return [...(own ? [own] : []), ...[...li.children].flatMap((c) => (/^(UL|OL)$/.test(c.tagName) ? listItems(c) : []))];
  });
}

/** The document as a flat run of headings, paragraphs, lists and tables. */
function pieces(root: Element, quote = false): Piece[] {
  const out: Piece[] = [];
  let loose = '';
  const flush = () => {
    if (squash(loose)) out.push({ kind: 'text', text: loose, quote });
    loose = '';
  };
  for (const child of root.childNodes) {
    if (child.nodeType === 3) {
      loose += child.nodeValue ?? '';
      continue;
    }
    if (child.nodeType !== 1) continue;
    const el = child as Element;
    const tag = el.tagName;
    if (/^(SCRIPT|STYLE|TEMPLATE|HEAD|META|LINK|NAV|HR|IMG|NOSCRIPT|BUTTON)$/.test(tag)) continue;
    if (/^H[1-6]$/.test(tag)) {
      flush();
      const text = bare(inline(el));
      if (text) out.push({ kind: 'heading', level: Number(tag[1]), text });
    } else if (tag === 'UL' || tag === 'OL') {
      flush();
      const items = listItems(el);
      if (items.length) out.push({ kind: 'list', ordered: tag === 'OL', items });
    } else if (tag === 'TABLE') {
      flush();
      const rows = [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map((c) => bare(inline(c)))).filter((r) => r.some(Boolean));
      if (rows.length) out.push({ kind: 'table', caption: bare(el.querySelector('caption')?.textContent ?? ''), rows });
    } else if (tag === 'PRE') {
      flush();
      for (const l of (el.textContent ?? '').split('\n')) if (l.trim()) out.push({ kind: 'text', text: `\`${squash(l).replace(/`/g, '')}\`` });
    } else if (tag === 'BLOCKQUOTE') {
      flush();
      out.push(...pieces(el, true));
    } else if (el.querySelector(BLOCKS)) {
      flush();
      out.push(...pieces(el, quote));
    } else if (/^(P|DIV|SECTION|ARTICLE|FIGURE|FIGCAPTION|ADDRESS|DT|DD)$/.test(tag)) {
      flush();
      if (squash(inline(el))) out.push({ kind: 'text', text: inline(el), quote });
    } else {
      const holder = el.ownerDocument.createElement('span');
      holder.append(el.cloneNode(true));
      loose += inline(holder);
    }
  }
  flush();
  return out;
}

/* ---------------------------------------------------------- what it all means */

const DETAIL = /^\**\s*(seo title|meta title|title|meta description|description|slug|url|web address|topic|category|tags|keywords|date)\s*:\s*\**\s*(.+?)\s*\**$/i;
const FAQ = /^(faqs?\b|frequently asked|common questions|questions and answers)/i;
const SOURCES = /^(references|sources|citations|further reading|bibliography)\b/i;
const ANSWER = /^(the )?(short answer|quick answer|tl;?\s?dr|in short)\b\s*:?\s*$/i;
const CTA = /^(call to action|cta)\b/i;
const TIP = /^(pro tips?|tips?|notes?|important|good to know|remember|warning|example|key takeaways?)\b.{0,20}$/i;
/** A short line set in bold on its own is a heading in all but name. */
const boldLine = (text: string) => {
  const m = /^\*\*([^*]+)\*\*$/.exec(squash(text));
  return m && m[1].split(/\s+/).length <= 14 ? squash(m[1]).replace(/:$/, '') : null;
};

function setDetail(found: Partial<Post>, name: string, raw: string) {
  const value = bare(raw).replace(/^["'](.*)["']$/, '$1');
  switch (name.toLowerCase()) {
    case 'title':
      found.title = value;
      break;
    case 'seo title':
    case 'meta title':
      found.seoTitle = value;
      break;
    case 'description':
    case 'meta description':
      found.description = value;
      break;
    case 'topic':
    case 'category':
      found.category = value;
      break;
    case 'tags':
    case 'keywords':
      found.tags = value.replace(/[[\]"']/g, '').split(/[,;]/).map((t) => t.trim()).filter(Boolean).slice(0, 4);
      break;
    case 'date': {
      const at = /^\d{4}-\d\d-\d\d$/.test(value) ? value : '';
      if (at) found.date = at;
      break;
    }
    default:
      found.slug = slugFrom(value.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/?(blog\/)?/i, ''));
  }
}

/** "W3C, [Understanding Target Size](https://…), read 9 Nov" as a reference. */
function sourceFrom(line: string): Source | null {
  const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(line) ?? /()(https?:\/\/[^\s<>)]+)/.exec(line);
  const tidy = (s: string) => bare(s).replace(/^[\s,.:;–—|()-]+|[\s,:;–—|(-]+$/g, '');
  if (!link) return tidy(line) ? { title: tidy(line), publisher: '', url: '' } : null;
  const url = link[2].replace(/[.,;]+$/, '');
  const before = tidy(line.slice(0, link.index));
  const after = tidy(line.slice(link.index + link[0].length));
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    // Left for the writer to fill in.
  }
  const named = link[1] && !/^https?:/.test(link[1]) ? tidy(link[1]) : '';
  return { title: named || before || host, publisher: (named && before) || host, url, ...(after ? { note: after } : {}) };
}

/** Reads a whole document. Pictures and layouts the blog does not have are left out, and said so in `notes`. */
export function importArticle(doc: Document): Imported {
  const found: Partial<Post> = {};
  const notes: string[] = [];
  let parts = pieces(doc.body);

  // Details typed at the top: "Title: …", "Tags: …", one to a line.
  while (parts[0]?.kind === 'text') {
    const lines = parts[0].text.split('\n').map(squash).filter((l) => l && !/^-{3,}$/.test(l));
    if (!lines.every((l) => DETAIL.test(l))) break;
    for (const l of lines) {
      const [, name, value] = DETAIL.exec(l)!;
      setDetail(found, name, value);
    }
    parts = parts.slice(1);
  }

  // The first top-level heading is the title, when it opens the article.
  const first = parts[0];
  const heads = parts.filter((p) => p.kind === 'heading');
  if (first?.kind === 'heading' && (first.level === 1 || heads.filter((h) => h.level <= first.level).length === 1)) {
    found.title ??= first.text;
    parts = parts.slice(1);
  }
  // Writers start their sections at different levels. Whatever is highest becomes a section.
  const top = Math.min(...parts.flatMap((p) => (p.kind === 'heading' ? [p.level] : [])), 7);

  const body: Block[] = [];
  const faq: { q: string; a: string }[] = [];
  const sources: Source[] = [];
  const cta = { title: '', text: '' };
  let answer = '';
  let part: 'body' | 'answer' | 'faq' | 'sources' | 'cta' = 'body';
  let flattened = 0;

  const ask = (q: string) => faq.push({ q: bare(q), a: '' });
  const reply = (a: string) => {
    const last = faq[faq.length - 1];
    if (last) last.a = squash(`${last.a} ${bare(a)}`);
  };

  for (const p of parts) {
    const bold = p.kind === 'text' ? boldLine(p.text) : null;
    const heading = p.kind === 'heading' ? p.text : bold;
    // These four can be named by a heading or by a line in bold.
    const opens = heading && (ANSWER.test(heading) ? 'answer' : FAQ.test(heading) ? 'faq' : SOURCES.test(heading) ? 'sources' : CTA.test(heading) ? 'cta' : null);
    if (opens) {
      part = opens;
      continue;
    }
    if (p.kind === 'heading') {
      // A question under the FAQ is written as a smaller heading; the next section ends it.
      if (part === 'faq' && (p.level > top || /\?$/.test(p.text))) {
        ask(p.text);
        continue;
      }
      if (part === 'cta' && p.level > top && !cta.title) {
        cta.title = p.text;
        continue;
      }
      part = 'body';
      if (p.level > top + 1) flattened += 1;
      body.push({ type: p.level === top ? 'h2' : 'h3', text: p.text });
      continue;
    }

    if (part === 'answer' && p.kind === 'text') {
      answer = bare(p.text);
      part = 'body';
      continue;
    }
    if (part === 'faq') {
      for (const raw of p.kind === 'text' ? [p.text] : p.kind === 'list' ? p.items : []) {
        const { lead, text } = splitLead(raw);
        const oneLine = /^(?:q\s*[:.]\s*)?([^?]{6,200}\?)\s+(?:a\s*[:.]\s*)?(\S[\s\S]+)$/i.exec(bare(raw));
        if (bold && p.kind === 'text') ask(bold);
        else if (lead && /\?$/.test(lead)) (ask(lead), reply(text));
        else if (/^(q\s*[:.]\s*)?[^.]{6,200}\?$/i.test(bare(raw))) ask(raw.replace(/^\**\s*q\s*[:.]\s*/i, ''));
        else if (oneLine && !faq[faq.length - 1]?.a) (ask(oneLine[1]), reply(oneLine[2]));
        else reply(raw.replace(/^\**\s*a\s*[:.]\s*/i, ''));
      }
      if (p.kind === 'table') notes.push('A table inside the questions was left out.');
      continue;
    }
    if (part === 'sources' && p.kind !== 'table') {
      for (const raw of p.kind === 'list' ? p.items : p.text.split('\n')) {
        const source = sourceFrom(raw);
        if (source) sources.push(source);
      }
      continue;
    }
    if (part === 'cta' && p.kind === 'text') {
      if (!cta.title) cta.title = bare(p.text);
      else cta.text = squash(`${cta.text} ${bare(p.text)}`);
      continue;
    }

    if (p.kind === 'list') {
      body.push({ type: 'list', items: p.items.map(lineItem), ...(p.ordered ? { ordered: true } : {}) });
    } else if (p.kind === 'table') {
      const width = Math.max(...p.rows.map((r) => r.length));
      const even = p.rows.map((r) => [...r, ...Array<string>(width - r.length).fill('')]);
      // One row is a box someone drew around a paragraph, not a table.
      if (even.length === 1) body.push({ type: 'tip', text: even[0].filter(Boolean).join(' ') });
      else body.push({ type: 'table', caption: p.caption, head: even[0], rows: even.slice(1) });
    } else if (bold) {
      body.push({ type: 'h3', text: bold });
    } else {
      const { lead, text } = splitLead(p.text);
      const label = lead ? squash(lead) : '';
      if (lead && ANSWER.test(label)) answer = bare(text);
      else if (p.quote || TIP.test(label)) body.push({ type: 'tip', text: squash(text), ...(label ? { label } : {}) });
      else body.push({ type: 'p', text: squash(text), ...(label ? { lead: label } : {}) });
    }
  }

  // The order every article here has: the answer, the sections, then the questions.
  found.body = [{ type: 'answer', text: answer }, ...body, ...(faq.length ? ([{ type: 'h2', text: FAQ_HEADING }, { type: 'faq', items: faq }] as Block[]) : [])];
  if (sources.length) found.sources = sources;
  if (cta.title && cta.text) found.cta = cta;
  if (found.title && !found.slug) found.slug = slugFrom(found.title);

  if (!answer) notes.push('No "Short answer" was found, so its box is empty. Write it in one or two sentences.');
  const pictures = doc.querySelectorAll('img').length;
  if (pictures) notes.push(`${pictures} ${pictures === 1 ? 'picture was' : 'pictures were'} left out. Articles here use a drawn cover and no pictures.`);
  if (flattened) notes.push('Some smaller headings were raised one level. Articles here have sections and sub-headings only.');
  if (sources.some((s) => !s.url)) notes.push('Some references have no link. Add one to each.');
  return { found, notes };
}

/* ------------------------------------------------------------------- files */

export const FILE_TYPES = '.docx,.md,.markdown,.txt,.html,.htm';
const FILE_MAX = 15 * 1024 * 1024;

const parse = (html: string) => importArticle(new DOMParser().parseFromString(html, 'text/html'));

export async function importMarkdown(source: string): Promise<Imported> {
  const { marked } = await import('marked');
  // Details between two `---` lines are read like any typed at the top.
  const text = source.replace(/^﻿?\s*---\r?\n([\s\S]*?)\r?\n---\r?\n/, '$1\n\n');
  return parse(await marked.parse(text, { gfm: true }));
}

export async function importHtml(html: string): Promise<Imported> {
  return parse(html);
}

/** Reads a chosen file. Throws a sentence meant for the reader. */
export async function importFile(file: File): Promise<Imported> {
  const type = file.name.toLowerCase().split('.').pop() ?? '';
  if (file.size > FILE_MAX) throw new Error('That file is over 15 MB. Remove its pictures and try again.');
  if (type === 'docx') {
    const { default: mammoth } = await import('mammoth');
    let html: string;
    try {
      const read = await mammoth.convertToHtml(
        { arrayBuffer: await file.arrayBuffer() },
        {
          styleMap: ["p[style-name='Title'] => h1:fresh", "p[style-name='Quote'] => blockquote:fresh", "p[style-name='Intense Quote'] => blockquote:fresh"],
          // Only counted, so the picture's data is not read.
          convertImage: mammoth.images.imgElement(async () => ({ src: '' })),
        },
      );
      html = read.value;
    } catch {
      throw new Error('That Word file could not be read. Open it in Word, save it again as .docx, then try once more.');
    }
    return parse(html);
  }
  if (type === 'md' || type === 'markdown' || type === 'txt') return importMarkdown(await file.text());
  if (type === 'html' || type === 'htm') return parse(await file.text());
  if (type === 'doc') throw new Error('That is an old Word file. In Word, choose Save as and pick .docx, then upload that.');
  throw new Error('Upload a Word (.docx), Markdown (.md), text (.txt) or web page (.html) file.');
}

/** The outline to hand a writer, or to paste into any writing tool. Importing it gives back every block. */
export const TEMPLATE = `Title: Up to 12 words
Description: One or two sentences, up to 30 words, for the card and search results.
Topic: UX audits
Tags: Tag one, Tag two

## Short answer

Answer the title's question in one or two sentences.

An opening paragraph: the problem, and who has it.

## First section heading

A paragraph. Add a [link](https://example.com) like this.

- **Bold start.** Then the rest of the point.
- A plain point.

> **Tip:** A short note that stands out.

### A sub-heading

More detail.

## Second section heading

| What | Before | After |
| --- | --- | --- |
| First row | 10 | 20 |
| Second row | 30 | 40 |

## Frequently asked questions

### A question a reader would ask?

Its answer.

### Another question?

Its answer.

## References

- Publisher name, [Title of the page](https://example.com/page), what it covers

## Call to action

### Title of the closing box

One sentence that invites the reader to run an audit.
`;
