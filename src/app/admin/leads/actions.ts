'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin';
import { STAGES, markLead } from '@/lib/leads';

/** Saves where things stand with one person, and the team's note about them. */
export async function saveLead(form: FormData) {
  if (!(await isAdmin())) redirect('/admin');
  const id = String(form.get('id') ?? '');
  if (!/^[a-f0-9]{20}$/.test(id)) redirect('/admin/leads');
  const stage = STAGES.find((s) => s.id === form.get('stage'))?.id ?? 'new';
  let saved = 'yes';
  try {
    await markLead(id, stage, String(form.get('note') ?? ''));
  } catch (err) {
    console.error('leads: could not save —', err instanceof Error ? err.message : err);
    saved = 'no';
  }
  revalidatePath('/admin/leads');
  redirect(`/admin/leads/${id}?saved=${saved}`);
}
