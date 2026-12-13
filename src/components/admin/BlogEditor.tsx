'use client';

import { useEffect, useId, useMemo, useRef, useState, type ClipboardEvent, type DragEvent } from 'react';
import { saveArticle } from '@/app/admin/blog/actions';
import { WORD_LIMITS, wordCount, type Block, type CoverBars, type Post, type Source } from '@/content/blog';
import { checkPost, cleanPost, isReady, itemLine, lineItem, safeHref, slugFrom, splitLead, typed } from '@/lib/blog/article';
import { FILE_TYPES, TEMPLATE, importFile, importHtml, importMarkdown, type Imported } from '@/lib/blog/import';

/**
 * The article editor. An article is the blog's own list of blocks, each edited
 * in its own box, so whatever is typed here fits the page's design. A file or a
 * paste fills the same boxes.
 */

const NAMES: Record<Block['type'], string> = {
  answer: 'Short answer',
  h2: 'Section heading',
  h3: 'Sub-heading',
  p: 'Paragraph',
  list: 'List',
  tip: 'Tip box',
  table: 'Table',
  faq: 'Questions and answers',
};
const EMPTY: Record<Block['type'], () => Block> = {
  answer: () => ({ type: 'answer', text: '' }),
  h2: () => ({ type: 'h2', text: '' }),
  h3: () => ({ type: 'h3', text: '' }),
  p: () => ({ type: 'p', text: '' }),
  list: () => ({ type: 'list', items: [] }),
  tip: () => ({ type: 'tip', text: '' }),
  table: () => ({ type: 'table', caption: '', head: ['', ''], rows: [['', ''], ['', '']] }),
  faq: () => ({ type: 'faq', items: [{ q: '', a: '' }] }),
};
const ADDABLE = Object.keys(NAMES) as Block['type'][];
const COLUMNS_MAX = 6;

/** `key` keeps a box's own element, and the cursor in it, when blocks move. */
type Held = { key: number; block: Block };
const bars = (post: Post): CoverBars => (post.art && 'rows' in post.art ? post.art : { title: '', chip: '', rows: [] });
const swap = <T,>(all: T[], i: number, value: T) => all.map((x, j) => (j === i ? value : x));
const without = <T,>(all: T[], i: number) => all.filter((_, j) => j !== i);

export function BlogEditor({
  id,
  initial,
  version: opened,
  liveSlug,
  changed,
  takenSlugs,
  topics,
}: {
  id: string;
  initial: Post;
  version: number;
  liveSlug: string | null;
  changed: boolean;
  takenSlugs: string[];
  topics: string[];
}) {
  const nextKey = useRef(0);
  const hold = (blocks: Block[]): Held[] => blocks.map((block) => ({ key: (nextKey.current += 1), block }));

  const [post, setPost] = useState(initial);
  const [blocks, setBlocks] = useState<Held[]>(() => initial.body.map((block, i) => ({ key: -1 - i, block })));
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [ownSlug, setOwnSlug] = useState(!!initial.slug);
  const [version, setVersion] = useState(opened);
  const [live, setLive] = useState(liveSlug);
  const [unsaved, setUnsaved] = useState(false);
  const [unpublished, setUnpublished] = useState(changed);
  const [busy, setBusy] = useState<'draft' | 'publish' | 'preview' | null>(null);
  const [message, setMessage] = useState<{ good: boolean; text: string } | null>(null);
  const [notes, setNotes] = useState<string[]>([]);

  const edit = (change: Partial<Post>) => {
    setPost((p) => ({ ...p, ...change }));
    setUnsaved(true);
    setMessage(null);
  };
  const editBlocks = (change: (all: Held[]) => Held[]) => {
    setBlocks(change);
    setUnsaved(true);
    setMessage(null);
  };

  const whole = useMemo(() => cleanPost({ ...post, slug: live ?? post.slug, tags: tags.split(','), body: blocks.map((b) => b.block) }), [post, live, tags, blocks]);
  const checks = useMemo(() => checkPost(whole, takenSlugs), [whole, takenSlugs]);
  const ready = isReady(checks);

  // Leaving with unsaved text asks first.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  async function save(kind: 'draft' | 'publish' | 'preview'): Promise<boolean> {
    setBusy(kind);
    setMessage(null);
    const saved = await saveArticle(id, version, whole, kind === 'publish').catch(() => ({ ok: false as const, message: 'There is no connection to the website. Your text is still here, so try again in a moment.' }));
    setBusy(null);
    if (!saved.ok) {
      setMessage({ good: false, text: saved.message });
      return false;
    }
    setVersion(saved.version);
    setUnsaved(false);
    setUnpublished(kind !== 'publish' && saved.live);
    if (kind === 'publish') setLive(saved.slug);
    setMessage({ good: true, text: kind === 'publish' ? 'Published. It is on the website now.' : 'Draft saved.' });
    return true;
  }

  /** The tab opens on the click, because browsers block one that opens later. */
  async function preview() {
    const tab = window.open('', '_blank');
    if (!unsaved && version) {
      if (tab) tab.location.href = `/admin/blog/${id}/preview`;
    } else if (await save('preview')) {
      if (tab) tab.location.href = `/admin/blog/${id}/preview`;
    } else {
      tab?.close();
    }
  }

  function take({ found, notes: said }: Imported) {
    const { body, tags: foundTags, ...rest } = found;
    const slug = live ?? (ownSlug && post.slug ? post.slug : (rest.slug ?? post.slug));
    setPost((p) => ({ ...p, ...rest, slug }));
    if (foundTags) setTags(foundTags.join(', '));
    if (body) setBlocks(hold(body));
    setNotes(said);
    setUnsaved(true);
    setMessage(null);
  }

  const written = blocks.some((b) => 'text' in b.block && b.block.text && b.block.type !== 'h2') || !!post.title;

  return (
    <div className="admin-editor">
      <div className="admin-editor-main">
        <Upload written={written} onRead={take} />
        {notes.length > 0 && (
          <div role="status" className="admin-notice">
            <b>Your article is in the boxes below. Check these:</b>
            <ul>
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        )}

        <section className="admin-card">
          <h2>Details</h2>
          <div className="admin-form">
            <label className="wide">
              <Limit name="Title" value={post.title} limit={WORD_LIMITS.title} />
              <input type="text" value={post.title} onChange={(e) => edit({ title: e.target.value, ...(ownSlug || live ? {} : { slug: slugFrom(e.target.value) }) })} maxLength={200} />
            </label>
            <label className="wide">
              <Limit name="Description" value={post.description} limit={WORD_LIMITS.description} />
              <textarea rows={2} value={post.description} onChange={(e) => edit({ description: e.target.value })} maxLength={600} />
              <small>Shown on the card, under the title and in search results.</small>
            </label>
            <label>
              Topic
              <input type="text" list="blog-topics" value={post.category} onChange={(e) => edit({ category: e.target.value })} maxLength={40} placeholder="Choose one or type a new one" />
              <datalist id="blog-topics">
                {topics.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
            <label>
              Tags
              <input
                type="text"
                value={tags}
                onChange={(e) => {
                  setTags(e.target.value);
                  edit({});
                }}
                placeholder="UX audit, Accessibility"
              />
            </label>
            <label>
              Web address
              <input
                type="text"
                value={live ?? post.slug}
                readOnly={!!live}
                onChange={(e) => {
                  setOwnSlug(!!e.target.value);
                  edit({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') });
                }}
                maxLength={80}
                spellCheck={false}
              />
              <small>{live ? 'It stays the same once published, so shared links keep working.' : `procurveux.com/blog/${post.slug || '…'}`}</small>
            </label>
            <label>
              Date
              <input type="date" value={post.date} onChange={(e) => edit({ date: e.target.value })} />
            </label>
            <label className="wide">
              Title for search results (optional)
              <input type="text" value={post.seoTitle ?? ''} onChange={(e) => edit({ seoTitle: e.target.value })} maxLength={120} placeholder={post.title ? `${post.title} | ProCurveUX` : ''} />
            </label>
            <label className="admin-tick wide">
              <input type="checkbox" checked={!!post.featured} onChange={(e) => edit({ featured: e.target.checked })} />
              Show it large at the top of the blog
            </label>
          </div>
        </section>

        <CoverFields value={bars(post)} onChange={(art) => edit({ art })} />

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Article</h2>
            <small>
              Type <code>**Bold start.** Then the rest</code> for a bold lead-in and <code>[words](https://…)</code> for a link.
            </small>
          </div>
          <ol className="admin-blocks">
            {blocks.map(({ key, block }, i) => (
              <li key={key} data-type={block.type}>
                <div className="admin-block-bar">
                  <b>{NAMES[block.type]}</b>
                  <div>
                    <button type="button" disabled={i === 0} aria-label={`Move ${NAMES[block.type]} up`} title="Move up" onClick={() => editBlocks((all) => swap(swap(all, i, all[i - 1]), i - 1, all[i]))}>
                      ↑
                    </button>
                    <button type="button" disabled={i === blocks.length - 1} aria-label={`Move ${NAMES[block.type]} down`} title="Move down" onClick={() => editBlocks((all) => swap(swap(all, i, all[i + 1]), i + 1, all[i]))}>
                      ↓
                    </button>
                    <button type="button" aria-label={`Remove ${NAMES[block.type]}`} onClick={() => editBlocks((all) => without(all, i))}>
                      Remove
                    </button>
                  </div>
                </div>
                <BlockFields block={block} onChange={(next) => editBlocks((all) => swap(all, i, { key, block: next }))} />
                <Add onAdd={(type) => editBlocks((all) => [...all.slice(0, i + 1), ...hold([EMPTY[type]()]), ...all.slice(i + 1)])} />
              </li>
            ))}
          </ol>
          {blocks.length === 0 && <Add onAdd={(type) => editBlocks(() => hold([EMPTY[type]()]))} />}
        </section>

        <Sources value={post.sources} onChange={(sources) => edit({ sources })} />

        <section className="admin-card">
          <div className="admin-card-head">
            <h2>Call to action</h2>
            <small>The dark box at the end. Its button opens the free audit.</small>
          </div>
          <div className="admin-form">
            <label className="wide">
              Title
              <input type="text" value={post.cta?.title ?? ''} onChange={(e) => edit({ cta: { title: e.target.value, text: post.cta?.text ?? '' } })} maxLength={200} />
            </label>
            <label className="wide">
              Text
              <textarea rows={2} value={post.cta?.text ?? ''} onChange={(e) => edit({ cta: { title: post.cta?.title ?? '', text: e.target.value } })} maxLength={600} />
            </label>
          </div>
        </section>
      </div>

      <aside className="admin-editor-side">
        <section className="admin-card">
          <div className="admin-card-head">
            <h2>{live ? 'On the website' : 'Draft'}</h2>
            <small>{unsaved ? 'Not saved yet' : version ? 'Saved' : 'New'}</small>
          </div>
          {live && (unpublished || unsaved) && <p className="admin-muted">Visitors still see the last version you published.</p>}
          <ul className="admin-checks">
            {checks.map((c) => (
              <li key={c.id} data-state={c.ok ? 'ok' : c.required ? 'needed' : 'advice'}>
                <span aria-hidden="true">{c.ok ? '✓' : c.required ? '!' : '–'}</span>
                <div>
                  {c.label}
                  <span className="admin-hidden">{c.ok ? ': done' : c.required ? ': needed' : ': optional'}</span>
                  {!c.ok && (
                    <small>
                      {c.required ? '' : 'Optional. '}
                      {c.hint}
                    </small>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <div className="admin-editor-actions">
            <button type="button" className="admin-button" disabled={!!busy || !ready || (!!live && !unsaved && !unpublished)} onClick={() => void save('publish')}>
              {busy === 'publish' ? 'Publishing…' : live ? 'Publish changes' : 'Publish on website'}
            </button>
            <button type="button" className="admin-button quiet" disabled={!!busy} onClick={() => void save('draft')}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="admin-button quiet" disabled={!!busy} onClick={() => void preview()}>
              Preview
            </button>
          </div>
          <p role={message && !message.good ? 'alert' : 'status'} className={message && !message.good ? 'admin-error' : 'admin-muted'}>
            {message?.text}
          </p>
          {live && (
            <a href={`/blog/${live}`} target="_blank" rel="noopener" className="admin-link">
              View on the website
            </a>
          )}
        </section>
      </aside>
    </div>
  );
}

/* ----------------------------------------------------------------- pieces */

function Limit({ name, value, limit }: { name: string; value: string; limit: number }) {
  const n = wordCount(value);
  return (
    <span className="admin-limit">
      {name}
      <small data-over={n > limit || undefined}>
        {n} of {limit} words
      </small>
    </span>
  );
}

function Add({ onAdd }: { onAdd: (type: Block['type']) => void }) {
  return (
    <select
      className="admin-add"
      aria-label="Add below"
      value=""
      onChange={(e) => {
        if (e.target.value) onAdd(e.target.value as Block['type']);
      }}
    >
      <option value="">+ Add below</option>
      {ADDABLE.map((type) => (
        <option key={type} value={type}>
          {NAMES[type]}
        </option>
      ))}
    </select>
  );
}

/** A file, or a paste with its formatting, read in this browser. */
function Upload({ written, onRead }: { written: boolean; onRead: (found: Imported) => void }) {
  const [state, setState] = useState<{ busy: boolean; error: string | null; over: boolean }>({ busy: false, error: null, over: false });
  const [pasting, setPasting] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function read(work: () => Promise<Imported>) {
    if (written && !window.confirm('Replace what is in the editor with this article?')) return;
    setState({ busy: true, error: null, over: false });
    try {
      onRead(await work());
      setPasting(false);
      setState({ busy: false, error: null, over: false });
    } catch (err) {
      setState({ busy: false, error: err instanceof Error ? err.message : 'That could not be read.', over: false });
    }
  }
  function drop(e: DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    setState((s) => ({ ...s, over: false }));
    if (file) void read(() => importFile(file));
  }
  function paste(e: ClipboardEvent) {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const plain = e.clipboardData.getData('text/plain');
    // A chat or code editor often copies Markdown inside a plain wrapper, where the marks say more than the HTML does.
    const formatted = /<(h[1-6]|li|table)\b/i.test(html);
    if (formatted || plain.trim()) void read(() => (formatted ? importHtml(html) : importMarkdown(plain)));
  }

  return (
    <section
      className="admin-card admin-upload"
      data-over={state.over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        if (!state.over) setState((s) => ({ ...s, over: true }));
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setState((s) => ({ ...s, over: false }));
      }}
      onDrop={drop}
    >
      <div>
        <h2>Upload an article</h2>
        <p className="admin-muted">Drop a Word, Markdown, text or HTML file here. Headings, lists, tables, links and questions go into the right boxes.</p>
      </div>
      <div className="admin-form-end">
        <button type="button" disabled={state.busy} onClick={() => input.current?.click()}>
          {state.busy ? 'Reading…' : 'Choose a file'}
        </button>
        <button type="button" className="admin-button quiet" aria-expanded={pasting} onClick={() => setPasting((p) => !p)}>
          Paste text
        </button>
        <a href={`data:text/markdown;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="procurveux-article-outline.md" className="admin-link">
          Download the outline
        </a>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Article file"
          accept={FILE_TYPES}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Cleared, so choosing the same file again after fixing it still counts as a change.
            e.target.value = '';
            if (file) void read(() => importFile(file));
          }}
        />
      </div>
      {pasting && (
        <label className="admin-paste">
          Paste the whole article here, from Google Docs, Word or a chat
          <textarea rows={3} value="" onChange={() => {}} onPaste={paste} autoFocus placeholder="Press Ctrl+V" />
        </label>
      )}
      {state.error && (
        <p role="alert" className="admin-error">
          {state.error}
        </p>
      )}
    </section>
  );
}

/** Text with a button that turns the chosen words into a link. */
function Prose({ value, rows, label, placeholder, onChange }: { value: string; rows: number; label: string; placeholder?: string; onChange: (value: string) => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  function link() {
    const el = box.current;
    if (!el) return;
    const { selectionStart: from, selectionEnd: to } = el;
    const words = value.slice(from, to).trim();
    const asked = window.prompt(words ? `Where should "${words}" link to?` : 'Link address. Tip: choose the words first.', 'https://')?.trim();
    if (!asked || asked === 'https://') return;
    const href = safeHref(asked) ? asked : `https://${asked}`;
    onChange(`${value.slice(0, from)}[${words || 'link text'}](${href.replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29')})${value.slice(to)}`);
  }
  return (
    <div className="admin-prose">
      <textarea ref={box} rows={rows} value={value} aria-label={label} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <button type="button" onClick={link}>
        Add link
      </button>
    </div>
  );
}

/** Rows that fit what is written, so nothing has to be scrolled inside a small box. */
const fit = (text: string, least: number) => Math.min(14, Math.max(least, text.split('\n').reduce((n, l) => n + Math.ceil((l.length || 1) / 95), 0)));

function BlockFields({ block, onChange }: { block: Block; onChange: (block: Block) => void }) {
  const name = useId();
  switch (block.type) {
    case 'answer':
      return <textarea rows={fit(block.text, 2)} value={block.text} aria-label="Short answer" placeholder="Answer the title's question in one or two sentences." onChange={(e) => onChange({ ...block, text: e.target.value })} />;
    case 'h2':
    case 'h3':
      return <input type="text" value={block.text} aria-label={NAMES[block.type]} maxLength={200} onChange={(e) => onChange({ ...block, text: e.target.value })} />;
    case 'p':
      return <LeadText lead={block.lead} text={block.text} label="Paragraph" rows={3} onChange={(lead, text) => onChange({ type: 'p', text, ...(lead ? { lead } : {}) })} />;
    case 'tip':
      return <LeadText lead={block.label} text={block.text} label="Tip box" rows={2} placeholder="**Tip:** A short note that stands out." onChange={(label, text) => onChange({ type: 'tip', text, ...(label ? { label } : {}) })} />;
    case 'list':
      return <ListFields block={block} name={name} onChange={onChange} />;
    case 'table':
      return <TableFields block={block} onChange={onChange} />;
    case 'faq':
      return (
        <div className="admin-pairs">
          {block.items.map((item, i) => (
            <div key={i}>
              <input type="text" value={item.q} aria-label={`Question ${i + 1}`} placeholder="Question" onChange={(e) => onChange({ ...block, items: swap(block.items, i, { ...item, q: e.target.value }) })} />
              <textarea rows={fit(item.a, 2)} value={item.a} aria-label={`Answer ${i + 1}`} placeholder="Answer" onChange={(e) => onChange({ ...block, items: swap(block.items, i, { ...item, a: e.target.value }) })} />
              <button type="button" aria-label={`Remove question ${i + 1}`} onClick={() => onChange({ ...block, items: without(block.items, i) })}>
                Remove question
              </button>
            </div>
          ))}
          <button type="button" onClick={() => onChange({ ...block, items: [...block.items, { q: '', a: '' }] })}>
            + Add a question
          </button>
        </div>
      );
  }
}

/** The text as it was typed is kept here: taking it apart and putting it back on every key would move the cursor. */
function LeadText({ lead, text, label, rows, placeholder, onChange }: { lead?: string; text: string; label: string; rows: number; placeholder?: string; onChange: (lead: string | undefined, text: string) => void }) {
  const [raw, setRaw] = useState(() => typed(lead, text));
  return (
    <Prose
      value={raw}
      rows={fit(raw, rows)}
      label={label}
      placeholder={placeholder}
      onChange={(value) => {
        setRaw(value);
        const split = splitLead(value);
        onChange(split.lead, split.text);
      }}
    />
  );
}

function ListFields({ block, name, onChange }: { block: Extract<Block, { type: 'list' }>; name: string; onChange: (block: Block) => void }) {
  const [raw, setRaw] = useState(() => block.items.map(itemLine).join('\n'));
  return (
    <>
      <div className="admin-choice" role="radiogroup" aria-label="Kind of list">
        {[false, true].map((ordered) => (
          <label key={String(ordered)}>
            <input type="radio" name={name} checked={!!block.ordered === ordered} onChange={() => onChange({ type: 'list', items: block.items, ...(ordered ? { ordered } : {}) })} />
            {ordered ? 'Numbers' : 'Bullets'}
          </label>
        ))}
      </div>
      <Prose
        value={raw}
        rows={fit(raw, 3)}
        label="List, one point on each line"
        placeholder="One point on each line"
        onChange={(value) => {
          setRaw(value);
          onChange({ ...block, items: value.split('\n').filter((l) => l.trim()).map(lineItem) });
        }}
      />
    </>
  );
}

function TableFields({ block, onChange }: { block: Extract<Block, { type: 'table' }>; onChange: (block: Block) => void }) {
  const { head, rows } = block;
  return (
    <div className="admin-grid">
      <div className="admin-scroll">
        <table>
          <thead>
            <tr>
              {head.map((cell, c) => (
                <th key={c}>
                  <input type="text" value={cell} aria-label={`Heading of column ${c + 1}`} placeholder={`Column ${c + 1}`} onChange={(e) => onChange({ ...block, head: swap(head, c, e.target.value) })} />
                </th>
              ))}
              <td />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {head.map((_, c) => (
                  <td key={c}>
                    <input type="text" value={row[c] ?? ''} aria-label={`Row ${r + 1}, column ${c + 1}`} onChange={(e) => onChange({ ...block, rows: swap(rows, r, head.map((_h, i) => (i === c ? e.target.value : (row[i] ?? '')))) })} />
                  </td>
                ))}
                <td>
                  <button type="button" aria-label={`Remove row ${r + 1}`} title="Remove row" onClick={() => onChange({ ...block, rows: without(rows, r) })}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="admin-grid-end">
        <button type="button" onClick={() => onChange({ ...block, rows: [...rows, head.map(() => '')] })}>
          + Row
        </button>
        <button type="button" disabled={head.length >= COLUMNS_MAX} onClick={() => onChange({ ...block, head: [...head, ''], rows: rows.map((r) => [...r, '']) })}>
          + Column
        </button>
        <button type="button" disabled={head.length <= 2} onClick={() => onChange({ ...block, head: head.slice(0, -1), rows: rows.map((r) => r.slice(0, head.length - 1)) })}>
          − Last column
        </button>
      </div>
      <input type="text" value={block.caption} aria-label="Note under the table" placeholder="Note under the table, such as its source (optional)" maxLength={300} onChange={(e) => onChange({ ...block, caption: e.target.value })} />
    </div>
  );
}

function Sources({ value, onChange }: { value: Source[]; onChange: (sources: Source[]) => void }) {
  const set = (i: number, change: Partial<Source>) => onChange(swap(value, i, { ...value[i], ...change }));
  return (
    <section className="admin-card">
      <div className="admin-card-head">
        <h2>References</h2>
        <small>Where the article&apos;s facts come from. Open each link once to check it works.</small>
      </div>
      <div className="admin-pairs">
        {value.map((s, i) => (
          <div key={i} className="admin-source">
            <input type="text" value={s.publisher} aria-label={`Reference ${i + 1}: publisher`} placeholder="Publisher" onChange={(e) => set(i, { publisher: e.target.value })} />
            <input type="text" value={s.title} aria-label={`Reference ${i + 1}: title`} placeholder="Title of the page" onChange={(e) => set(i, { title: e.target.value })} />
            <input type="text" value={s.note ?? ''} aria-label={`Reference ${i + 1}: note`} placeholder="Note (optional)" onChange={(e) => set(i, { note: e.target.value })} />
            <input type="url" value={s.url} aria-label={`Reference ${i + 1}: link`} placeholder="https://" onChange={(e) => set(i, { url: e.target.value })} />
            <button type="button" aria-label={`Remove reference ${i + 1}`} onClick={() => onChange(without(value, i))}>
              Remove reference
            </button>
          </div>
        ))}
        <button type="button" onClick={() => onChange([...value, { title: '', publisher: '', url: '' }])}>
          + Add a reference
        </button>
      </div>
    </section>
  );
}

/** The cover draws itself from the sections. A headline figure is the other choice. */
function CoverFields({ value, onChange }: { value: CoverBars; onChange: (art: CoverBars) => void }) {
  const name = useId();
  const [figure, setFigure] = useState(value.rows.length > 0);
  const rows = [0, 1, 2].map((i) => value.rows[i] ?? { label: '', value: '', share: i ? 50 : 100, ...(i ? {} : { strong: true }) });
  const set = (i: number, change: Partial<CoverBars['rows'][number]>) => onChange({ ...value, rows: swap(rows, i, { ...rows[i], ...change }) });
  return (
    <section className="admin-card">
      <h2>Cover</h2>
      <div className="admin-choice" role="radiogroup" aria-label="What the cover shows">
        <label>
          <input
            type="radio"
            name={name}
            checked={!figure}
            onChange={() => {
              setFigure(false);
              onChange({ title: '', chip: '', rows: [] });
            }}
          />
          The article&apos;s sections (drawn for you)
        </label>
        <label>
          <input type="radio" name={name} checked={figure} onChange={() => setFigure(true)} />
          A figure from the article
        </label>
      </div>
      {figure && (
        <div className="admin-form">
          <label>
            Figure title
            <input type="text" value={value.title} maxLength={24} placeholder="Conversion rate" onChange={(e) => onChange({ ...value, title: e.target.value })} />
          </label>
          <label>
            Small label
            <input type="text" value={value.chip} maxLength={14} placeholder="41k pages" onChange={(e) => onChange({ ...value, chip: e.target.value })} />
          </label>
          {rows.map((r, i) => (
            <fieldset key={i} className="admin-figure wide">
              <legend>
                Bar {i + 1}
                {i === 0 ? ', in bright blue' : ''}
              </legend>
              <input type="text" value={r.label} maxLength={14} aria-label={`Bar ${i + 1}: name`} placeholder="Name" onChange={(e) => set(i, { label: e.target.value })} />
              <input type="text" value={r.value} maxLength={8} aria-label={`Bar ${i + 1}: figure`} placeholder="11.1%" onChange={(e) => set(i, { value: e.target.value })} />
              <label>
                Length
                <input type="range" min={5} max={100} value={r.share} aria-label={`Bar ${i + 1}: length`} onChange={(e) => set(i, { share: Number(e.target.value) })} />
              </label>
            </fieldset>
          ))}
        </div>
      )}
    </section>
  );
}
