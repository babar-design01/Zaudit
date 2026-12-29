'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getAdmin, mustCan, refreshMemberSession } from '@/lib/admin';
import {
  deleteMember,
  getMember,
  hashPassword,
  listMembers,
  newMemberId,
  normalizeEmail,
  passwordMatches,
  passwordProblem,
  permissionsFrom,
  saveMember,
  type Permissions,
} from '@/lib/admin-users';
import { normalizeEmail as validEmail } from '@/lib/email';

const PAGE = '/admin/users';
const text = (form: FormData, name: string, max: number) => String(form.get(name) ?? '').trim().slice(0, max);

export type Typed = { name: string; email: string; permissions: Permissions };
export type FormState = { error: string | null; field: 'name' | 'email' | 'password' | null; typed: Typed | null };

const failed = (error: string, field: FormState['field'], typed: Typed): FormState => ({ error, field, typed });

/** Adds a team member, or changes one. What was typed comes back with an error, so nothing has to be chosen twice. */
export async function saveUser(_: FormState, form: FormData): Promise<FormState> {
  await mustCan('owner');
  const id = text(form, 'id', 12);
  const typed: Typed = { name: text(form, 'name', 80), email: normalizeEmail(text(form, 'email', 120)), permissions: permissionsFrom(form) };
  const password = String(form.get('password') ?? '');

  if (!typed.name) return failed('Enter their name.', 'name', typed);
  if (!validEmail(typed.email)) return failed('Enter a valid email address.', 'email', typed);

  const everyone = await listMembers();
  const held = id ? everyone.find((m) => m.id === id) : null;
  if (id && !held) return failed('This person was deleted meanwhile. Go back to Users.', null, typed);
  if (everyone.some((m) => m.email === typed.email && m.id !== id)) return failed('Someone on the team already uses that email.', 'email', typed);

  try {
    if (held) {
      await saveMember({ ...held, name: typed.name, email: typed.email, permissions: typed.permissions }, held.at);
    } else {
      const problem = passwordProblem(password);
      if (problem) return failed(problem, 'password', typed);
      await saveMember({ id: newMemberId(), ...typed, active: true, version: 1, createdAt: Date.now(), ...(await hashPassword(password)) });
    }
  } catch (err) {
    console.error('users: could not save —', err instanceof Error ? err.message : err);
    return failed('It could not be saved. Try again in a moment.', null, typed);
  }
  revalidatePath(PAGE);
  redirect(`${PAGE}?done=${held ? 'saved' : 'added'}`);
}

/** Sets a new password the owner hands over. Their sessions end. */
export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  await mustCan('owner');
  const held = await getMember(text(form, 'id', 12));
  if (!held) redirect(`${PAGE}?done=gone`);
  const typed: Typed = { name: held.name, email: held.email, permissions: held.permissions };
  const password = String(form.get('password') ?? '');
  const problem = passwordProblem(password);
  if (problem) return failed(problem, 'password', typed);
  await saveMember({ ...held, ...(await hashPassword(password)), version: held.version + 1 }, held.at);
  revalidatePath(PAGE);
  redirect(`${PAGE}/${held.id}?done=password`);
}

/** Switching someone off keeps their record and permissions, and ends their sessions. */
export async function toggleUser(form: FormData) {
  await mustCan('owner');
  const held = await getMember(text(form, 'id', 12));
  if (!held) redirect(`${PAGE}?done=gone`);
  await saveMember({ ...held, active: !held.active, version: held.version + 1 }, held.at);
  revalidatePath(PAGE);
  redirect(`${PAGE}/${held.id}?done=${held.active ? 'off' : 'on'}`);
}

export async function removeUser(form: FormData) {
  await mustCan('owner');
  const held = await getMember(text(form, 'id', 12));
  if (held) await deleteMember(held.id, held.at);
  revalidatePath(PAGE);
  redirect(`${PAGE}?done=deleted`);
}

export type OwnState = { error: string | null; done: boolean };

/** A team member changing their own password. This browser stays signed in; any other ends. */
export async function changeOwnPassword(_: OwnState, form: FormData): Promise<OwnState> {
  const me = await getAdmin();
  if (!me || me.kind !== 'member') redirect('/admin');
  const held = await getMember(me.id);
  if (!held) redirect('/admin');
  const current = String(form.get('current') ?? '');
  const next = String(form.get('password') ?? '');
  if (!(await passwordMatches(held, current))) return { error: 'Your current password is not right.', done: false };
  const problem = passwordProblem(next);
  if (problem) return { error: problem, done: false };
  if (next === current) return { error: 'Choose a password different from the current one.', done: false };
  const saved = await saveMember({ ...held, ...(await hashPassword(next)), version: held.version + 1 }, held.at);
  await refreshMemberSession(saved);
  return { error: null, done: true };
}
