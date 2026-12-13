import { randomBytes } from 'node:crypto';
import { unstable_cache } from 'next/cache';
import { POSTS, type Post } from '@/content/blog';
import { blobEnabled, names, serverless } from '@/lib/blob-store';

/**
 * Articles written in the admin. Those that came with the code stay in
 * `content/blog.ts`; `allPosts` is the two together, and is what the blog's
 * pages read.
 *
 * Every save is a new object, `blog/<id>/<time>-<live|draft>.json`, and never
 * overwrites the last, so nobody is ever served half of a change. The newest
 * `live` one is what visitors read. A newer `draft` beside it holds changes that
 * have not been published yet.
 */

export type State = 'live' | 'draft';
export type Article = {
  id: string;
  /** When the newest version was saved, which is also its name. */
  version: number;
  post: Post;
  /** The version visitors read, if there is one. */
  live: { version: number; post: Post } | null;
};

const PREFIX = 'blog/';
const DIR = '.data/blog';
export const BLOG_TAG = 'blog';

export const newId = () => randomBytes(5).toString('hex');
export const safeId = (id: string) => /^[a-f0-9]{10}$/.test(id);

type Name = { name: string; id: string; version: number; state: State };
type Newest = { latest: Name; live: Name | null };

export function readNames(found: string[]): Name[] {
  return found.flatMap((name) => {
    const m = /^blog\/([a-f0-9]{10})\/(\d{13})-(live|draft)\.json$/.exec(name);
    return m ? [{ name, id: m[1], version: Number(m[2]), state: m[3] as State }] : [];
  });
}

/** The newest version of each article, and the newest live one. */
export function newest(found: Name[]): Map<string, Newest> {
  const out = new Map<string, Newest>();
  for (const n of [...found].sort((a, b) => a.version - b.version)) {
    out.set(n.id, { latest: n, live: n.state === 'live' ? n : (out.get(n.id)?.live ?? null) });
  }
  return out;
}

async function listNames(id = ''): Promise<Name[]> {
  if (blobEnabled()) return readNames(await names(`${PREFIX}${id}`));
  if (serverless()) return [];
  const { readdir } = await import('node:fs/promises');
  const ids = id ? [id] : await readdir(DIR).catch(() => [] as string[]);
  const files = await Promise.all(ids.map(async (i) => (await readdir(`${DIR}/${i}`).catch(() => [] as string[])).map((f) => `${PREFIX}${i}/${f}`)));
  return readNames(files.flat());
}

async function read(name: string): Promise<Post> {
  if (blobEnabled()) {
    const { get } = await import('@vercel/blob');
    const found = await get(name, { access: 'private' });
    if (!found || found.statusCode !== 200) throw new Error(`blog: could not read ${name}`);
    return (await new Response(found.stream).json()) as Post;
  }
  const { readFile } = await import('node:fs/promises');
  return JSON.parse(await readFile(`.data/${name}`, 'utf8')) as Post;
}

async function remove(old: Name[]): Promise<void> {
  if (!old.length) return;
  if (blobEnabled()) {
    const { del } = await import('@vercel/blob');
    await del(old.map((n) => n.name));
  } else {
    const { rm } = await import('node:fs/promises');
    for (const n of old) await rm(`.data/${n.name}`, { force: true });
  }
}

/* -------------------------------------------------------------- the website */

async function livePosts(): Promise<Post[]> {
  const live = [...newest(await listNames()).values()].flatMap((a) => (a.live ? [a.live] : []));
  return Promise.all(live.map((n) => read(n.name)));
}

/** The pages are refreshed when something is published, so the day is only a safety net. */
const cachedLivePosts = unstable_cache(livePosts, ['blog-live'], { tags: [BLOG_TAG], revalidate: 86_400 });

/** Newest first. On the same day, the ones from the admin come before the ones in the code. */
export const merge = (written: Post[]): Post[] => [...written, ...POSTS].sort((a, b) => b.date.localeCompare(a.date));

/**
 * Every article a visitor can read. When storage cannot be read this throws,
 * on purpose: a page that fails to refresh keeps its last good copy, while one
 * rebuilt from half a list would drop published articles.
 */
export async function allPosts(): Promise<Post[]> {
  // A build can be handed an old cache, so it reads the real thing.
  return merge(await (process.env.NEXT_PHASE === 'phase-production-build' ? livePosts() : cachedLivePosts()));
}

/* ---------------------------------------------------------------- the admin */

async function load(id: string, { latest, live }: Newest): Promise<Article> {
  const post = await read(latest.name);
  return { id, version: latest.version, post, live: live && { version: live.version, post: live.version === latest.version ? post : await read(live.name) } };
}

/** Every article written in the admin, the last changed first. */
export async function listArticles(): Promise<Article[]> {
  const found = await Promise.all([...newest(await listNames())].map(([id, n]) => load(id, n)));
  return found.sort((a, b) => b.version - a.version);
}

export async function getArticle(id: string): Promise<Article | null> {
  if (!safeId(id)) return null;
  const found = newest(await listNames(id)).get(id);
  return found ? load(id, found) : null;
}

/**
 * Saves a new version and returns its number. Publishing replaces everything
 * before it. A draft replaces only earlier drafts, so visitors keep the live one.
 */
export async function putArticle(id: string, post: Post, state: State): Promise<number> {
  if (!safeId(id)) throw new Error('bad article id');
  const before = await listNames(id);
  const version = Math.max(Date.now(), ...before.map((n) => n.version + 1));
  const name = `${PREFIX}${id}/${version}-${state}.json`;
  if (blobEnabled()) {
    const { put } = await import('@vercel/blob');
    await put(name, JSON.stringify(post), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  } else if (serverless()) {
    throw new Error('Storage is not set up on this deployment.');
  } else {
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${DIR}/${id}`, { recursive: true });
    await writeFile(`.data/${name}`, JSON.stringify(post));
  }
  // The newest version wins either way, so old ones left behind do no harm.
  await remove(before.filter((n) => state === 'live' || n.state === 'draft')).catch(() => {});
  return version;
}

/** Takes an article off the website and keeps it as a draft. */
export async function unpublishArticle(id: string): Promise<void> {
  const article = await getArticle(id);
  if (!article) return;
  const live = (await listNames(id)).filter((n) => n.state === 'live');
  await putArticle(id, article.post, 'draft');
  await remove(live);
}

/** Deletes an article for good, every version of it. */
export async function removeArticle(id: string): Promise<void> {
  if (safeId(id)) await remove(await listNames(id));
}
