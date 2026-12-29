import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { AREAS, getMember, listMembers, normalizeEmail, passwordMatches, type Area, type Level, type Member, type Permissions } from './admin-users';

/**
 * The gate on `/admin`. The owner signs in with `ADMIN_PASSWORD`; without it the
 * page does not exist at all, so a deployment is closed until someone chooses to
 * open it. The owner can then add team members, each with their own email,
 * password and permissions (see admin-users.ts).
 *
 * The owner's cookie holds a keyed hash of the password rather than a session, so
 * there is nothing to store. A member's cookie names them and the version of
 * their record, signed with the same key: switching them off or resetting their
 * password raises the version, which ends their sessions. Changing
 * `ADMIN_PASSWORD` signs everyone out.
 */

const COOKIE = 'audix_admin';
const THIRTY_DAYS = 60 * 60 * 24 * 30;
const ATTEMPTS = { windowMs: 15 * 60_000, max: 8 };

const attempts = new Map<string, number[]>();

export type Admin =
  | { kind: 'owner'; name: string }
  | { kind: 'member'; id: string; name: string; email: string; permissions: Permissions };

export const adminEnabled = () => !!process.env.ADMIN_PASSWORD;

const key = () => process.env.ADMIN_PASSWORD as string;
const ownerToken = () => createHmac('sha256', key()).update('audix-admin-session').digest('hex');
const memberSignature = (id: string, version: number) => createHmac('sha256', key()).update(`audix-admin-member:${id}:${version}`).digest('hex');

function same(a: string, b: string): boolean {
  // Hashed first so the comparison takes the same time whatever the length.
  const hash = (s: string) => createHmac('sha256', 'audix-admin-compare').update(s).digest();
  return timingSafeEqual(hash(a), hash(b));
}

/** Who is signed in, or null. Read once per request. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  if (!adminEnabled()) return null;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  if (same(value, ownerToken())) return { kind: 'owner', name: 'Owner' };

  const match = /^m\.([a-f0-9]{12})\.(\d+)\.([a-f0-9]{64})$/.exec(value);
  if (!match || !same(match[3], memberSignature(match[1], Number(match[2])))) return null;
  const member = await getMember(match[1]);
  if (!member || !member.active || member.version !== Number(match[2])) return null;
  return { kind: 'member', id: member.id, name: member.name || member.email, email: member.email, permissions: member.permissions };
});

/** Whether this person may see an area (`view`) or change things in it (`edit`). The owner may do everything. */
export function can(admin: Admin | null, area: Area, level: Exclude<Level, 'none'> = 'view'): boolean {
  if (!admin) return false;
  if (admin.kind === 'owner') return true;
  const has = admin.permissions[area];
  return level === 'view' ? has === 'view' || has === 'edit' : has === 'edit';
}

/** The first area this person may open, for where `/admin` sends them. */
export function firstArea(admin: Admin): Area | null {
  return AREAS.find((a) => can(admin, a.id))?.id ?? null;
}

/** Kept for anything that only needs "is someone signed in". */
export async function isAdmin(): Promise<boolean> {
  return !!(await getAdmin());
}

export const isOwner = async () => (await getAdmin())?.kind === 'owner';

/** For server actions and routes: anyone without the permission is sent back to the admin's front page. */
export async function mustCan(area: Area | 'owner', level: Exclude<Level, 'none'> = 'edit'): Promise<Admin> {
  const me = await getAdmin();
  if (!me || (area === 'owner' ? me.kind !== 'owner' : !can(me, area, level))) redirect('/admin');
  return me;
}

/**
 * Per process and in memory, like the audit's own limit: it slows a guesser rather than stopping a determined one.
 * Only wrong passwords count, so a team signing in from one office is never locked out by its own sign-ins.
 */
function recentFailures(ip: string): number[] {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < ATTEMPTS.windowMs);
  attempts.set(ip, recent);
  return recent;
}
const tooManyAttempts = (ip: string) => recentFailures(ip).length >= ATTEMPTS.max;
const failed = (ip: string): 'wrong' => {
  recentFailures(ip).push(Date.now());
  return 'wrong';
};

async function setCookie(value: string) {
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/admin',
    maxAge: THIRTY_DAYS,
  });
}

/** With no email, the password is the owner's. With one, it is that team member's. */
export async function signIn(email: string, password: string, ip: string): Promise<'ok' | 'wrong' | 'limited'> {
  if (!adminEnabled()) return 'wrong';
  if (tooManyAttempts(ip)) return 'limited';
  const typed = normalizeEmail(email);
  if (!typed) {
    if (!same(password, key())) return failed(ip);
    await setCookie(ownerToken());
    return 'ok';
  }
  const member = (await listMembers()).find((m) => m.email === typed);
  // Checked even when there is no such person, so the answer takes as long either way.
  const ok = member ? await passwordMatches(member, password) : (await passwordMatches(DUMMY, password), false);
  if (!member || !ok || !member.active) return failed(ip);
  await setCookie(`m.${member.id}.${member.version}.${memberSignature(member.id, member.version)}`);
  return 'ok';
}

/** Signs this browser in again after a member changes their own password, which raised their version. */
export async function refreshMemberSession(member: Member): Promise<void> {
  await setCookie(`m.${member.id}.${member.version}.${memberSignature(member.id, member.version)}`);
}

const DUMMY: Member = {
  id: '000000000000',
  name: '',
  email: '',
  permissions: Object.fromEntries(AREAS.map((a) => [a.id, 'none'])) as Permissions,
  active: false,
  version: 0,
  createdAt: 0,
  at: 0,
  salt: 'AAAAAAAAAAAAAAAAAAAAAA',
  hash: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
};

export async function signOut(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: '/admin' });
}
