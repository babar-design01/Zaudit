import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { PATHNAME_MAX, blobEnabled, names, serverless } from './blob-store';

/**
 * The admin's team: people other than the owner who may sign in, each with their
 * own email, password and permissions. The owner is not stored here; they sign
 * in with `ADMIN_PASSWORD` and can always do everything.
 *
 * Like the leads' marks, a record lives in the name of an object rather than in
 * its body: listing names is the store's one read that is never stale, and a
 * permission taken away has to be gone on the very next request.
 */

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

/** The parts of the admin a person can be let into. */
export const AREAS = [
  { id: 'overview', href: '/admin', label: 'Overview', editable: false, what: 'Totals, chart and recent audits' },
  { id: 'inbox', href: '/admin/inbox', label: 'Inbox', editable: true, what: 'Edit: mark messages answered, delete them' },
  { id: 'leads', href: '/admin/leads', label: 'Leads', editable: true, what: 'Edit: change stage and notes' },
  { id: 'audits', href: '/admin/audits', label: 'Audits', editable: false, what: 'Every audit, and its CSV' },
  { id: 'visitors', href: '/admin/visitors', label: 'Visitors', editable: false, what: 'Everyone who ran an audit, and the CSV' },
  { id: 'map', href: '/admin/map', label: 'Map', editable: false, what: 'Where audits come from' },
  { id: 'weekly', href: '/admin/weekly', label: 'Weekly audits', editable: true, what: 'Edit: add, pause, delete and run websites' },
  { id: 'blog', href: '/admin/blog', label: 'Blog', editable: true, what: 'Edit: write, publish and remove articles' },
  { id: 'plugin', href: '/admin/plugin', label: 'Figma plugin', editable: false, what: 'Plugin usage' },
] as const;

export type Area = (typeof AREAS)[number]['id'];
export type Level = 'none' | 'view' | 'edit';
export type Permissions = Record<Area, Level>;

export type Member = {
  id: string;
  name: string;
  email: string;
  permissions: Permissions;
  active: boolean;
  /** Raised on every password reset or switch-off, which ends the sessions signed with the old one. */
  version: number;
  createdAt: number;
  /** When this record was last saved. The newest one wins. */
  at: number;
  salt: string;
  hash: string;
};

const PREFIX = 'admin-users/';
const DIR = '.data';
const FILE = `${DIR}/admin-users.txt`;
export const PASSWORD_MIN = 10;
const KEY_LENGTH = 32;

/** One letter per area in AREAS order: n, v or e. Short, because it sits in an object name. */
const LEVELS: Level[] = ['none', 'view', 'edit'];
const packPermissions = (p: Permissions) => AREAS.map((a) => p[a.id][0]).join('');
function unpackPermissions(code: string): Permissions {
  return Object.fromEntries(
    AREAS.map((a, i) => {
      const level = LEVELS.find((l) => l[0] === code[i]) ?? 'none';
      // An area with nothing to change cannot be given more than a look.
      return [a.id, level === 'edit' && !a.editable ? 'view' : level];
    }),
  ) as Permissions;
}

export const noAccess = (): Permissions => Object.fromEntries(AREAS.map((a) => [a.id, 'none'])) as Permissions;

/** Reads the permissions grid from a form, one `perm_<area>` field per area. */
export function permissionsFrom(form: FormData): Permissions {
  return Object.fromEntries(
    AREAS.map((a) => {
      const level = LEVELS.find((l) => l === form.get(`perm_${a.id}`)) ?? 'none';
      return [a.id, level === 'edit' && !a.editable ? 'view' : level];
    }),
  ) as Permissions;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
const safeId = (id: string) => /^[a-f0-9]{12}$/.test(id);

function recordName(m: Member): string {
  const body = {
    n: m.name.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 80),
    e: m.email,
    p: packPermissions(m.permissions),
    a: m.active ? 1 : 0,
    v: m.version,
    c: m.createdAt,
    s: m.salt,
    h: m.hash,
  };
  return `${PREFIX}${m.id}/${m.at}-${Buffer.from(JSON.stringify(body)).toString('base64url')}`;
}

/** The newest record for each person. A name ending in `-deleted` removes them. */
export function membersFrom(pathnames: string[]): Member[] {
  const newest = new Map<string, { at: number; member: Member | null }>();
  for (const name of pathnames) {
    const match = /^admin-users\/([a-f0-9]{12})\/(\d{13})-([A-Za-z0-9_-]+)$/.exec(name);
    if (!match) continue;
    const at = Number(match[2]);
    if (at < (newest.get(match[1])?.at ?? 0)) continue;
    if (match[3] === 'deleted') {
      newest.set(match[1], { at, member: null });
      continue;
    }
    try {
      const b = JSON.parse(Buffer.from(match[3], 'base64url').toString('utf8'));
      newest.set(match[1], {
        at,
        member: {
          id: match[1],
          name: String(b.n ?? ''),
          email: String(b.e ?? ''),
          permissions: unpackPermissions(String(b.p ?? '')),
          active: b.a === 1,
          version: Number(b.v) || 0,
          createdAt: Number(b.c) || at,
          at,
          salt: String(b.s ?? ''),
          hash: String(b.h ?? ''),
        },
      });
    } catch {
      // Not one of ours.
    }
  }
  return [...newest.values()].flatMap((x) => (x.member ? [x.member] : [])).sort((a, b) => a.name.localeCompare(b.name) || a.email.localeCompare(b.email));
}

export async function listMembers(): Promise<Member[]> {
  if (blobEnabled()) return membersFrom(await names(PREFIX));
  if (serverless()) return [];
  const { readFile } = await import('node:fs/promises');
  return membersFrom((await readFile(FILE, 'utf8').catch(() => '')).split('\n'));
}

export async function getMember(id: string): Promise<Member | null> {
  if (!safeId(id)) return null;
  return (await listMembers()).find((m) => m.id === id) ?? null;
}

async function write(name: string, id: string): Promise<void> {
  if (name.length > PATHNAME_MAX) throw new Error('record too long');
  if (blobEnabled()) {
    const before = await names(`${PREFIX}${id}/`);
    const { del, put } = await import('@vercel/blob');
    await put(name, '1', { access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
    const old = before.filter((n) => n !== name);
    if (old.length) await del(old).catch(() => {});
    return;
  }
  if (serverless()) throw new Error('Storage is not set up on this deployment.');
  const { appendFile, mkdir } = await import('node:fs/promises');
  await mkdir(DIR, { recursive: true });
  await appendFile(FILE, name + '\n');
}

/** Saves a person. `at` is set here, one past the stored one, so two saves in a millisecond still order. */
export async function saveMember(member: Omit<Member, 'at'>, previousAt = 0): Promise<Member> {
  const saved = { ...member, at: Math.max(Date.now(), previousAt + 1) };
  await write(recordName(saved), saved.id);
  return saved;
}

export async function deleteMember(id: string, previousAt = 0): Promise<void> {
  if (!safeId(id)) return;
  await write(`${PREFIX}${id}/${Math.max(Date.now(), previousAt + 1)}-deleted`, id);
}

export const newMemberId = () => randomUUID().replace(/-/g, '').slice(0, 12);

/* ---------------------------------------------------------------- passwords */

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEY_LENGTH);
  return { salt: salt.toString('base64url'), hash: hash.toString('base64url') };
}

export async function passwordMatches(member: Member, password: string): Promise<boolean> {
  if (!member.salt || !member.hash) return false;
  const want = Buffer.from(member.hash, 'base64url');
  const got = await scrypt(password, Buffer.from(member.salt, 'base64url'), KEY_LENGTH);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Why a password will not do, or null. */
export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > 200) return 'Use at most 200 characters.';
  return null;
}

/** A password the owner can hand over: 16 letters and digits, no look-alikes. */
export function generatePassword(): string {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...randomBytes(16)].map((b) => letters[b % letters.length]).join('');
}
