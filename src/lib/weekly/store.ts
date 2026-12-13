import { createHmac, timingSafeEqual } from 'node:crypto';
import type { GoalId } from '@/lib/audit/framework';

/**
 * The websites audited every week, and how each audit went.
 *
 * A site is one small private object, rewritten when the admin edits it. A run
 * is never rewritten, so it is kept in an object's name, like the audit log in
 * lib/usage.ts: one `list` reads them all. The two are separate so the job that
 * adds a run can never undo an edit made at the same moment.
 *
 * On a machine of its own both are files in `.data/weekly`.
 */

export const MAX_SITES = 50;
export const MAX_EMAILS = 5;

export type WeeklySite = {
  id: string;
  url: string;
  /** What to call it. Empty shows the host. */
  name: string;
  emails: string[];
  goal: GoalId;
  /** 0 is Sunday. */
  day: number;
  paused: boolean;
  /** The date the schedule last started: added, moved to another day, or resumed. */
  since: string;
  createdAt: number;
};

export type WeeklyRun = {
  site: string;
  at: number;
  /** Run by the schedule rather than by someone pressing the button. */
  auto: boolean;
  ok: boolean;
  /** The report's id. Null when there is no report to open. */
  report: string | null;
  score: number | null;
  band: string | null;
  issues: number;
  critical: number;
  /** People the result was emailed to. */
  sent: number;
  /** Why the audit failed, or why the email did not go. */
  note: string | null;
};

const DIR = '.data/weekly';
const SITES = 'weekly/sites/';
const RUNS = 'weekly/runs/';
const CLAIMS = 'weekly/claims/';
const PATHNAME_MAX = 950;
const PAGES_MAX = 10;

const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const serverless = () => !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
/** A serverless host without storage keeps nothing, so it must not pretend to. */
export const storageReady = () => blobEnabled() || !serverless();

const safeId = (id: string) => /^[a-f0-9]{10}$/.test(id);

async function names(prefix: string): Promise<string[]> {
  const { list } = await import('@vercel/blob');
  const out: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < PAGES_MAX; page += 1) {
    const found = await list({ prefix, limit: 1000, cursor });
    out.push(...found.blobs.map((b) => b.pathname));
    if (!found.hasMore || !found.cursor) break;
    cursor = found.cursor;
  }
  return out;
}

/* ------------------------------------------------------------------- sites */

export async function getSite(id: string): Promise<WeeklySite | null> {
  if (!safeId(id)) return null;
  if (blobEnabled()) {
    const { get } = await import('@vercel/blob');
    // Past the cache: an edit has to count from the next read on.
    const found = await get(`${SITES}${id}.json`, { access: 'private', useCache: false }).catch(() => null);
    if (!found || found.statusCode !== 200) return null;
    return (await new Response(found.stream).json()) as WeeklySite;
  }
  if (serverless()) return null;
  const { readFile } = await import('node:fs/promises');
  return readFile(`${DIR}/sites/${id}.json`, 'utf8').then((t) => JSON.parse(t) as WeeklySite).catch(() => null);
}

/** Every site, oldest first. */
export async function listSites(): Promise<WeeklySite[]> {
  let ids: string[] = [];
  if (blobEnabled()) {
    ids = (await names(SITES)).map((n) => n.slice(SITES.length).replace(/\.json$/, ''));
  } else if (!serverless()) {
    const { readdir } = await import('node:fs/promises');
    ids = (await readdir(`${DIR}/sites`).catch(() => [] as string[])).map((n) => n.replace(/\.json$/, ''));
  }
  const sites = await Promise.all(ids.map(getSite));
  return sites.filter((s): s is WeeklySite => !!s).sort((a, b) => a.createdAt - b.createdAt);
}

export async function putSite(site: WeeklySite): Promise<void> {
  if (!safeId(site.id)) throw new Error('bad site id');
  if (blobEnabled()) {
    const { put } = await import('@vercel/blob');
    await put(`${SITES}${site.id}.json`, JSON.stringify(site), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  if (serverless()) throw new Error('Storage is not set up on this deployment.');
  const { mkdir, writeFile } = await import('node:fs/promises');
  await mkdir(`${DIR}/sites`, { recursive: true });
  await writeFile(`${DIR}/sites/${site.id}.json`, JSON.stringify(site));
}

/** The site and its history. Reports already made stay, since people may hold a link to them. */
export async function removeSite(id: string): Promise<void> {
  if (!safeId(id)) return;
  if (blobEnabled()) {
    const { del } = await import('@vercel/blob');
    await del([`${SITES}${id}.json`, ...(await names(`${RUNS}${id}/`)), ...(await names(`${CLAIMS}${id}/`))]);
    return;
  }
  if (serverless()) return;
  const { rm } = await import('node:fs/promises');
  await rm(`${DIR}/sites/${id}.json`, { force: true });
  await rm(`${DIR}/runs/${id}.jsonl`, { force: true });
  await rm(`${DIR}/claims/${id}`, { force: true, recursive: true });
}

/* -------------------------------------------------------------------- runs */

const runName = (r: WeeklyRun) => `${RUNS}${r.site}/${r.at}-${Buffer.from(JSON.stringify(r)).toString('base64url')}`;

function readRun(pathname: string): WeeklyRun | null {
  const match = /\/\d+-([A-Za-z0-9_-]+)$/.exec(pathname);
  if (!match) return null;
  try {
    return JSON.parse(Buffer.from(match[1], 'base64url').toString('utf8')) as WeeklyRun;
  } catch {
    return null;
  }
}

export async function addRun(run: WeeklyRun): Promise<void> {
  if (!safeId(run.site)) return;
  if (blobEnabled()) {
    const { put } = await import('@vercel/blob');
    const short = { ...run, note: run.note?.slice(0, 160) ?? null };
    const name = runName(short).length <= PATHNAME_MAX ? runName(short) : runName({ ...short, note: null });
    await put(name, '1', { access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  if (serverless()) return;
  const { appendFile, mkdir } = await import('node:fs/promises');
  await mkdir(`${DIR}/runs`, { recursive: true });
  await appendFile(`${DIR}/runs/${run.site}.jsonl`, JSON.stringify(run) + '\n');
}

/** Runs by site id, newest first. Pass an id to read one site's. */
export async function listWeeklyRuns(id = ''): Promise<Map<string, WeeklyRun[]>> {
  let runs: WeeklyRun[] = [];
  if (blobEnabled()) {
    runs = (await names(id ? `${RUNS}${id}/` : RUNS)).map(readRun).filter((r): r is WeeklyRun => !!r);
  } else if (!serverless()) {
    const { readdir, readFile } = await import('node:fs/promises');
    const files = id ? [`${id}.jsonl`] : await readdir(`${DIR}/runs`).catch(() => [] as string[]);
    for (const file of files) {
      const text = await readFile(`${DIR}/runs/${file}`, 'utf8').catch(() => '');
      runs.push(...text.split('\n').filter(Boolean).map((line) => JSON.parse(line) as WeeklyRun));
    }
  }
  const by = new Map<string, WeeklyRun[]>();
  for (const run of runs.sort((a, b) => b.at - a.at)) by.set(run.site, [...(by.get(run.site) ?? []), run]);
  return by;
}

/**
 * Takes one site's audit for one day, so a job that fires twice, which the host
 * does not rule out, still audits and emails once. False when it is already taken.
 */
export async function claim(id: string, day: string): Promise<boolean> {
  if (!safeId(id)) return false;
  try {
    if (blobEnabled()) {
      const { put } = await import('@vercel/blob');
      await put(`${CLAIMS}${id}/${day}`, '1', { access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: false });
      return true;
    }
    if (serverless()) return false;
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${DIR}/claims/${id}`, { recursive: true });
    await writeFile(`${DIR}/claims/${id}/${day}`, '1', { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

/* -------------------------------------------------------------- stop links */

/** Names one person on one site's list without putting their address in a link. */
export function stopToken(id: string, email: string): string {
  const key = process.env.BLOB_READ_WRITE_TOKEN || 'local';
  return createHmac('sha256', key).update(`stop|${id}|${email}`).digest('hex').slice(0, 32);
}

/** Takes that person off the list. `absent` when the site or the person is no longer there. */
export async function stopEmails(id: string, token: string): Promise<'stopped' | 'absent'> {
  const site = await getSite(id);
  if (!site || !/^[a-f0-9]{32}$/.test(token)) return 'absent';
  const same = (a: string, b: string) => timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const emails = site.emails.filter((e) => !same(stopToken(id, e), token));
  if (emails.length === site.emails.length) return 'absent';
  await putSite({ ...site, emails });
  return 'stopped';
}
