'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin';
import { GOALS } from '@/lib/audit/framework';
import { assertPublicUrl } from '@/lib/audit/net';
import { normalizeEmail } from '@/lib/email';
import { dayKey } from '@/lib/weekly/schedule';
import { MAX_EMAILS, MAX_SITES, getSite, listSites, putSite, removeSite } from '@/lib/weekly/store';

const PAGE = '/admin/weekly';
const text = (form: FormData, name: string, max: number) => String(form.get(name) ?? '').trim().slice(0, max);

export type Typed = { url: string; name: string; emails: string; goal: string; day: string };
export type SaveState = { error: string | null; field: 'url' | 'emails' | null; typed: Typed | null };

/** Adds a website, or changes one. What was typed comes back with an error, so nothing has to be typed twice. */
export async function saveSite(_: SaveState, form: FormData): Promise<SaveState> {
  if (!(await isAdmin())) redirect('/admin');
  const typed: Typed = { url: text(form, 'url', 300), name: text(form, 'name', 80), emails: text(form, 'emails', 800), goal: text(form, 'goal', 20), day: text(form, 'day', 1) };
  const refuse = (error: string, field: SaveState['field']): SaveState => ({ error, field, typed });

  const id = text(form, 'id', 10);
  const held = id ? await getSite(id) : null;
  if (id && !held) return refuse('That website is no longer on the list. Add it again.', null);

  const words = [...new Set(typed.emails.split(/[\s,;]+/).filter(Boolean))];
  const bad = words.find((w) => !normalizeEmail(w));
  if (bad) return refuse(`"${bad}" is not an email address.`, 'emails');
  const emails = [...new Set(words.map((w) => normalizeEmail(w)!))];
  if (!emails.length) return refuse('Add at least one email address.', 'emails');
  if (emails.length > MAX_EMAILS) return refuse(`Up to ${MAX_EMAILS} email addresses for each website.`, 'emails');

  const goal = GOALS.find((g) => g.id === typed.goal)?.id ?? 'health';
  const day = /^[0-6]$/.test(typed.day) ? Number(typed.day) : 1;
  const today = dayKey(Date.now());

  let saved = 'changed';
  try {
    if (held) {
      await putSite({ ...held, name: typed.name, emails, goal, day, since: held.day === day ? held.since : today });
    } else {
      let url: string;
      try {
        const checked = await assertPublicUrl(typed.url);
        checked.hash = '';
        url = checked.href;
      } catch (err) {
        return refuse(err instanceof Error ? err.message : 'That address cannot be audited.', 'url');
      }
      const sites = await listSites();
      if (sites.some((s) => s.url === url)) return refuse('That address is already on the list.', 'url');
      if (sites.length >= MAX_SITES) return refuse(`The list holds up to ${MAX_SITES} websites. Remove one first.`, null);
      await putSite({ id: randomBytes(5).toString('hex'), url, name: typed.name, emails, goal, day, paused: false, since: today, createdAt: Date.now() });
      saved = 'added';
    }
  } catch (err) {
    console.error('weekly: could not save a site —', err);
    return refuse('It could not be saved. Try again in a moment.', null);
  }
  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=${saved}`);
}

/** Pausing keeps the website and its history. Resuming starts from the next chosen weekday. */
export async function pauseSite(form: FormData) {
  if (!(await isAdmin())) redirect('/admin');
  const site = await getSite(text(form, 'id', 10));
  if (site) await putSite({ ...site, paused: !site.paused, since: dayKey(Date.now()) });
  revalidatePath(PAGE);
  redirect(PAGE);
}

export async function deleteSite(form: FormData) {
  if (!(await isAdmin())) redirect('/admin');
  await removeSite(text(form, 'id', 10));
  revalidatePath(PAGE);
  redirect(`${PAGE}?saved=removed`);
}
