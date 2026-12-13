import { randomBytes } from 'node:crypto';
import { PLAN_CHOICES } from '@/lib/plan-request';

/**
 * Messages and plan requests from the contact form, for the admin's inbox.
 *
 * Each message is one private object that is never rewritten. The object holds
 * everything that was sent, and its name holds enough to list it, so one `list`
 * shows the whole inbox without opening each message (see lib/usage.ts, which
 * does the same). Whether it has been answered is a second, empty object, so
 * marking one can never damage the message itself.
 *
 * On a machine of its own both are files in `.data/inbox`.
 */

export type Kind = 'plan' | 'report' | 'message';
export type Status = 'open' | 'answered';

export type Sent = {
  name: string;
  email: string;
  /** The label the form shows: "Pro", "Not sure yet". Empty when none was chosen. */
  plan: string;
  website: string;
  message: string;
  /** Only from a report's own form. `path` is null when the address sent was not one of our reports. */
  report: { path: string | null; host: string; score: number | null; issues: number | null } | null;
};
export type Message = Sent & { id: string; at: number };

/** What the list shows, without opening the message. */
export type Summary = { id: string; at: number; kind: Kind; name: string; email: string; plan: string; site: string; preview: string; status: Status };

const DIR = '.data/inbox';
const MESSAGES = 'inbox/messages/';
const STATES = 'inbox/states/';
const PATHNAME_MAX = 950;
const PAGES_MAX = 10;
/** How long the side menu's count is reused, since every admin page shows it. */
const COUNT_TTL_MS = 60_000;

const blobEnabled = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const serverless = () => !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;

export const safeId = (id: string) => /^\d{13}-[a-f0-9]{10}$/.test(id);
export const kindOf = (m: Pick<Sent, 'plan' | 'report'>): Kind => (m.plan ? 'plan' : m.report ? 'report' : 'message');

/** A website as typed, as a link. Null for anything that is not a web address. */
export function webLink(typed: string): string | null {
  if (!typed) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(typed) && !/^[^/]+:\d+/.test(typed) ? typed : `https://${typed}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

/** The path of one of our own reports. The address comes from the visitor, so nothing else becomes a link. */
export function reportPath(address: string): string | null {
  try {
    return /^\/report\/[\w-]{1,80}$/.exec(new URL(address).pathname)?.[0] ?? null;
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------------- listing */

type Short = { n: string; e: string; p: string; s: string; m: string; r: 0 | 1 };

const hostOf = (link: string | null) => (link ? new URL(link).hostname.replace(/^www\./, '') : '');

function shorten(m: Message): Short {
  return {
    n: m.name.slice(0, 80),
    e: m.email,
    p: m.plan,
    s: (m.report?.host || hostOf(webLink(m.website)) || m.website).slice(0, 80),
    m: m.message.replace(/\s+/g, ' ').slice(0, 140),
    r: m.report ? 1 : 0,
  };
}

/** The object's name, giving up the least useful details first when it will not fit. */
export function nameOf(m: Message): string {
  const short = shorten(m);
  const name = (s: Short) => `${MESSAGES}${m.id}-${Buffer.from(JSON.stringify(s)).toString('base64url')}`;
  const attempts: Short[] = [short, { ...short, m: short.m.slice(0, 50) }, { ...short, m: '' }, { ...short, m: '', s: '', n: short.n.slice(0, 30) }, { ...short, m: '', s: '', n: short.n.slice(0, 30), e: short.e.slice(0, 60) }];
  return attempts.map(name).find((n) => n.length <= PATHNAME_MAX) ?? name(attempts[attempts.length - 1]);
}

export function readName(pathname: string): Omit<Summary, 'status'> | null {
  const match = /^inbox\/messages\/((\d{13})-[a-f0-9]{10})-([A-Za-z0-9_-]+)$/.exec(pathname);
  if (!match) return null;
  try {
    const s = JSON.parse(Buffer.from(match[3], 'base64url').toString('utf8')) as Short;
    return { id: match[1], at: Number(match[2]), kind: s.p ? 'plan' : s.r ? 'report' : 'message', name: s.n, email: s.e, plan: s.p, site: s.s, preview: s.m };
  } catch {
    return null;
  }
}

/** The whole inbox from object names alone. The latest mark on a message wins. */
export function summariesFrom(pathnames: string[]): Summary[] {
  const marks = new Map<string, { at: number; status: Status }>();
  for (const name of pathnames) {
    const mark = /^inbox\/states\/(\d{13}-[a-f0-9]{10})\/(\d{13})-(open|answered)$/.exec(name);
    if (!mark) continue;
    const at = Number(mark[2]);
    if (at >= (marks.get(mark[1])?.at ?? 0)) marks.set(mark[1], { at, status: mark[3] as Status });
  }
  return pathnames
    .flatMap((name) => readName(name) ?? [])
    .map((s) => ({ ...s, status: marks.get(s.id)?.status ?? 'open' }))
    .sort((a, b) => b.at - a.at);
}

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

async function filesIn(dir: string): Promise<string[]> {
  const { readdir } = await import('node:fs/promises');
  return readdir(`${DIR}/${dir}`).catch(() => [] as string[]);
}

/** Every message, newest first. */
export async function listInbox(): Promise<Summary[]> {
  let all: string[] = [];
  if (blobEnabled()) {
    all = await names('inbox/');
  } else if (!serverless()) {
    const { readFile } = await import('node:fs/promises');
    const messages = await Promise.all((await filesIn('messages')).map(async (f) => nameOf(JSON.parse(await readFile(`${DIR}/messages/${f}`, 'utf8')) as Message)));
    all = [...messages, ...(await filesIn('states')).map((f) => STATES + f.replace('_', '/'))];
  }
  const summaries = summariesFrom(all);
  counted = { at: Date.now(), open: summaries.filter((s) => s.status === 'open').length };
  return summaries;
}

let counted: { at: number; open: number } | null = null;

/** How many messages wait for an answer. A store that cannot be read must not take every admin page down with it. */
export async function waiting(): Promise<number> {
  if (counted && Date.now() - counted.at < COUNT_TTL_MS) return counted.open;
  try {
    return (await listInbox()).filter((s) => s.status === 'open').length;
  } catch (err) {
    console.warn('inbox: could not count messages —', err instanceof Error ? err.message : err);
    return 0;
  }
}

/* ------------------------------------------------------------ one message */

/** Keeps a message. False when there is nowhere to keep it or the store refused, so the caller can find another road. */
export async function saveMessage(sent: Sent): Promise<boolean> {
  const at = Date.now();
  const message: Message = { ...sent, id: `${at}-${randomBytes(5).toString('hex')}`, at };
  try {
    if (blobEnabled()) {
      const { put } = await import('@vercel/blob');
      await put(nameOf(message), JSON.stringify(message), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
    } else if (serverless()) {
      return false;
    } else {
      const { mkdir, writeFile } = await import('node:fs/promises');
      await mkdir(`${DIR}/messages`, { recursive: true });
      await writeFile(`${DIR}/messages/${message.id}.json`, JSON.stringify(message));
    }
    counted = null;
    return true;
  } catch (err) {
    console.error('inbox: could not keep a message —', err instanceof Error ? err.message : err);
    return false;
  }
}

export async function getMessage(id: string): Promise<(Message & { status: Status }) | null> {
  if (!safeId(id)) return null;
  if (blobEnabled()) {
    const [found, states] = await Promise.all([names(`${MESSAGES}${id}-`), names(`${STATES}${id}/`)]);
    if (!found[0]) return null;
    const { get } = await import('@vercel/blob');
    const blob = await get(found[0], { access: 'private' });
    if (!blob || blob.statusCode !== 200) return null;
    const message = (await new Response(blob.stream).json()) as Message;
    return { ...message, status: summariesFrom([found[0], ...states])[0]?.status ?? 'open' };
  }
  if (serverless()) return null;
  const { readFile } = await import('node:fs/promises');
  const text = await readFile(`${DIR}/messages/${id}.json`, 'utf8').catch(() => null);
  if (!text) return null;
  const message = JSON.parse(text) as Message;
  const states = (await filesIn('states')).map((f) => STATES + f.replace('_', '/'));
  return { ...message, status: summariesFrom([nameOf(message), ...states])[0]?.status ?? 'open' };
}

export async function markMessage(id: string, status: Status): Promise<void> {
  if (!safeId(id)) return;
  const mark = `${Date.now()}-${status}`;
  if (blobEnabled()) {
    const before = await names(`${STATES}${id}/`);
    const { del, put } = await import('@vercel/blob');
    await put(`${STATES}${id}/${mark}`, '1', { access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
    // The newest mark wins either way, so old ones left behind do no harm.
    if (before.length) await del(before).catch(() => {});
  } else if (!serverless()) {
    const { mkdir, writeFile } = await import('node:fs/promises');
    await mkdir(`${DIR}/states`, { recursive: true });
    await writeFile(`${DIR}/states/${id}_${mark}`, '1');
  }
  counted = null;
}

/** Deletes the message for good, with its marks. */
export async function removeMessage(id: string): Promise<void> {
  if (!safeId(id)) return;
  if (blobEnabled()) {
    const all = [...(await names(`${MESSAGES}${id}-`)), ...(await names(`${STATES}${id}/`))];
    const { del } = await import('@vercel/blob');
    if (all.length) await del(all);
  } else if (!serverless()) {
    const { rm } = await import('node:fs/promises');
    await rm(`${DIR}/messages/${id}.json`, { force: true });
    for (const f of await filesIn('states')) if (f.startsWith(`${id}_`)) await rm(`${DIR}/states/${f}`, { force: true });
  }
  counted = null;
}

/** "Re: your Pro plan request", for the reply. */
export function replySubject(m: Sent): string {
  if (m.plan) return PLAN_CHOICES.find((c) => c.label === m.plan)?.value === 'unsure' ? 'Re: choosing a ProCurveUX plan' : `Re: your ProCurveUX ${m.plan} plan request`;
  return m.report ? `Re: your UX report for ${m.report.host || 'your site'}` : 'Re: your message to ProCurveUX';
}

/** Opens the reader's own mail app with the answer started and the message quoted under it. */
export function replyLink(m: Sent): string {
  // A very long link is cut off or refused by some mail apps.
  const said = m.message.length > 900 ? `${m.message.slice(0, 900)}…` : m.message;
  const body = `Hi ${m.name.split(' ')[0]},\n\n\n\n${said.split('\n').map((line) => `> ${line}`).join('\n')}`;
  return `mailto:${encodeURIComponent(m.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(replySubject(m))}&body=${encodeURIComponent(body)}`;
}
