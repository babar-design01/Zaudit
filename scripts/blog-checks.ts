/**
 * Checks for the blog's admin that need no network: `npm run test:blog`.
 * Exits non-zero when one fails.
 */
import { isDeepStrictEqual } from 'node:util';
import { JSDOM } from 'jsdom';
import { POSTS, featuredPost, type Post } from '../src/content/blog';
import { blankPost, checkPost, cleanPost, isReady, itemLine, lineItem, safeHref, slugFrom } from '../src/lib/blog/article';
import { TEMPLATE, importHtml, importMarkdown } from '../src/lib/blog/import';
import { merge, newest, readNames } from '../src/lib/blog/store';

(globalThis as { DOMParser?: unknown }).DOMParser = new JSDOM('').window.DOMParser;

let failed = 0;
function check(what: string, ok: boolean, got?: unknown) {
  console.log(`  ${ok ? 'ok   ' : 'FAIL '} ${what}${ok || got === undefined ? '' : ` — got ${JSON.stringify(got)}`}`);
  if (!ok) failed += 1;
}
const types = (p: Partial<Post>) => (p.body ?? []).map((b) => b.type).join(' ');

async function main() {
  console.log('reading a written article');
  const t = (await importMarkdown(TEMPLATE)).found;
  check('the outline gives back every block', types(t) === 'answer p h2 p list tip h3 p h2 table h2 faq', types(t));
  check('its details are read', t.title === 'Up to 12 words' && t.category === 'UX audits' && t.tags?.join() === 'Tag one,Tag two' && t.slug === 'up-to-12-words' && !!t.description, t);
  check('its questions, references and closing box are read', JSON.stringify(t.sources) === JSON.stringify([{ title: 'Title of the page', publisher: 'Publisher name', url: 'https://example.com/page', note: 'what it covers' }]) && t.cta?.title === 'Title of the closing box' && t.body?.some((b) => b.type === 'faq' && b.items.length === 2 && b.items[1].a === 'Its answer.') === true, [t.sources, t.cta, t.body?.at(-1)]);
  check('the outline passes every required check once saved', isReady(checkPost(cleanPost({ ...blankPost(), ...t }))), checkPost(cleanPost({ ...blankPost(), ...t })).filter((c) => !c.ok));
  check('a bold start becomes a lead-in, and a link stays a link', JSON.stringify(t.body).includes('{"lead":"Bold start.","text":"Then the rest of the point."}') && JSON.stringify(t.body).includes('[link](https://example.com)'));

  const front = (await importMarkdown('---\ntitle: "Quoted: title"\ntags: [a, b]\nslug: /blog/My-Post\n---\n# Ignored\n\nText.')).found;
  check('details between --- lines are read, and win over the heading', front.title === 'Quoted: title' && front.slug === 'my-post' && front.tags?.join() === 'a,b' && types(front) === 'answer p', front);

  const word = (await importHtml('<h1>My title</h1><p>Intro.</p><h1>One</h1><p>A</p><h2>Sub</h2><p>B</p><h3>Deep</h3><h1>Two</h1><p><strong>Heading in bold</strong></p><p>C<img src="x"></p>')) ;
  check('Word headings: the first is the title, the rest are sections', word.found.title === 'My title' && types(word.found) === 'answer p h2 p h3 p h3 h2 h3 p', types(word.found));
  check('a picture left out is said', word.notes.some((n) => n.startsWith('1 picture was left out')), word.notes);

  const docs = (await importHtml('<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1"><h2><span>TL;DR</span></h2><p><span>Do </span><span style="font-weight:700">this</span><span>.</span></p><h2>Why</h2><p><span style="font-weight:700">Note: </span><span>See </span><a href="https://www.google.com/url?q=https://w3.org/x&sa=D"><span>W3C</span></a></p><p><a href="https://www.procurveux.com/ux-laws?a=1#b">laws</a></p><ul><li><p>one</p><ul><li>two</li></ul></li></ul></b>')).found;
  check('a Google Docs paste: answer, tip, real links, nested list', docs.body?.[0].type === 'answer' && docs.body[0].text === 'Do this.' && JSON.stringify(docs.body.slice(1)) === JSON.stringify([{ type: 'h2', text: 'Why' }, { type: 'tip', text: 'See [W3C](https://w3.org/x)', label: 'Note:' }, { type: 'p', text: '[laws](/ux-laws?a=1#b)' }, { type: 'list', items: ['one', 'two'] }]), docs.body);

  const faq = (await importHtml('<h2>A</h2><p>x</p><h2>FAQ</h2><p><b>Is it free?</b></p><p>Yes.</p><p>It is.</p><p><b>How long?</b> A minute.</p><h2>Sources</h2><p>https://www.nngroup.com/articles/x/</p><p>Smith 2020</p>')).found;
  check('questions in bold are found, and a bare address becomes a reference', JSON.stringify(faq.body?.at(-1)) === JSON.stringify({ type: 'faq', items: [{ q: 'Is it free?', a: 'Yes. It is.' }, { q: 'How long?', a: 'A minute.' }] }) && faq.sources?.[0].publisher === 'nngroup.com' && faq.sources[1].title === 'Smith 2020', [faq.body?.at(-1), faq.sources]);

  console.log('keeping it safe');
  const evil = cleanPost({ ...blankPost(), title: ' A\n title ', author: 'constructor', date: 'x', tags: ['#One', 'One', '', 5], body: [{ type: 'p', text: 'go [here](javascript:alert(1)) or [there](//evil.example) or [ok](/x)', onclick: 'x' }, { type: 'html', text: '<b>' }, { type: 'table', head: ['a', 'b'], rows: [['1'], ['', '']] }, { type: 'list', items: ['', { lead: 'L', text: '' }] }, null, 7] });
  check('unsafe links lose the link, unknown blocks go', JSON.stringify(evil.body) === JSON.stringify([{ type: 'p', text: 'go here) or there or [ok](/x)' }, { type: 'table', caption: '', head: ['a', 'b'], rows: [['1', '']] }, { type: 'list', items: ['L'] }]), evil.body);
  check('details are tidied', evil.title === 'A title' && evil.author === 'muhammad-babar' && evil.tags.join() === 'One' && /^\d{4}-/.test(evil.date), evil);
  check('rubbish in gives an empty article, not an error', [null, 5, 'x', [], { body: 'x', tags: {}, sources: [1] }].every((v) => cleanPost(v).body.length === 0));
  check('only web, page and email links are safe', ['https://a.co', '/blog', '#x', 'mailto:a@b.co'].every(safeHref) && ['javascript:x', ' javascript:x', '//a.co', '/\\a.co', 'data:text/html,x', 'https://', 'a.co'].every((h) => !safeHref(h)));
  check('cleaning twice changes nothing', POSTS.every((p) => JSON.stringify(cleanPost(cleanPost(p))) === JSON.stringify(cleanPost(p))));
  check('an existing article keeps every block and reference', POSTS.every((p) => isDeepStrictEqual(cleanPost(p).body, p.body) && cleanPost(p).sources.length === p.sources.length), POSTS.filter((p) => cleanPost(p).body.length !== p.body.length).map((p) => p.slug));

  console.log('before it goes live');
  const good = cleanPost({ ...POSTS[0], slug: 'a-new-one' });
  const missing = (over: object, slugs?: string[]) => checkPost(cleanPost({ ...good, ...over }), slugs).filter((c) => c.required && !c.ok).map((c) => c.id).join();
  check('an article shaped like ours is ready', missing({}) === '', missing({}));
  check('an empty one is not', missing({ ...blankPost() }) === 'title,description,category,slug,answer,sections', missing({ ...blankPost() }));
  check('each rule catches its own mistake', [
    missing({ title: 'one two three four five six seven eight nine ten eleven twelve thirteen' }) === 'title',
    missing({ description: 'word '.repeat(31) }) === 'description',
    missing({ slug: POSTS[3].slug }) === 'slug' && missing({ slug: 'author' }) === 'slug' && missing({ slug: 'A b' }) === 'slug' && missing({}, ['a-new-one']) === 'slug',
    missing({ date: '2999-01-01' }) === 'date' && missing({ date: '2026-02-31' }) === 'date',
    missing({ body: good.body.slice(1) }) === 'answer',
    missing({ body: [...good.body, good.body[2]] }) === 'sections',
    missing({ body: [...good.body, { type: 'faq', items: [{ q: 'Q', a: '' }] }] }) === 'faq',
    missing({ sources: [{ title: 'T', publisher: 'P', url: 'w3.org' }] }) === 'sources',
    missing({ cta: { title: 'x', text: '' } }) === 'cta',
  ].every(Boolean));
  check('a web address is short and clean', slugFrom('Tap target size: 24px, 44pt & “why”') === 'tap-target-size-24px-44pt-why' && slugFrom("Don't café") === 'dont-cafe' && slugFrom('long words '.repeat(12)).length <= 70 && !slugFrom('long words '.repeat(12)).endsWith('-'));
  check('a list line reads back as it was', ['plain', { lead: 'Lead.', text: 'rest' }].every((i) => JSON.stringify(lineItem(itemLine(i))) === JSON.stringify(i)));

  console.log('versions');
  const id = 'a'.repeat(10);
  const n = (v: number, s: string, i = id) => `blog/${i}/${1797000000000 + v}-${s}.json`;
  const state = (found: string[]) => newest(readNames(found)).get(id);
  check('a newer draft never hides the live one', state([n(2, 'draft'), n(1, 'live')])?.live?.version === 1797000000001 && state([n(2, 'draft'), n(1, 'live')])?.latest.state === 'draft');
  check('the newest live one wins over leftovers', state([n(3, 'live'), n(1, 'live'), n(2, 'draft')])?.latest.version === 1797000000003 && state([n(1, 'draft')])?.live === null);
  check('other files are ignored', readNames(['blog/../x/1797000000000-live.json', 'blog/aaaaaaaaaa/1-live.json', n(1, 'off')]).length === 0);
  const mine = { ...good, date: POSTS[0].date, featured: true };
  check('a new article comes first on its day, and can be featured', merge([mine])[0] === mine && featuredPost(merge([mine])) === mine && merge([{ ...mine, date: '2026-11-07' }]).findIndex((p) => p.slug === 'a-new-one') === POSTS.filter((p) => p.date > '2026-11-07').length);
  check('without one the blog is as it was', merge([]).map((p) => p.slug).join() === POSTS.map((p) => p.slug).join());

  console.log(failed ? `\n${failed} failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
}

void main();
