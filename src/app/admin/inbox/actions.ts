'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { mustCan } from '@/lib/admin';
import { getMessage, markMessage, removeMessage } from '@/lib/inbox';

const PAGE = '/admin/inbox';

/** Marks a message answered, or puts it back with the ones that wait. */
export async function setStatus(form: FormData) {
  await mustCan('inbox');
  const id = String(form.get('id') ?? '');
  const answered = form.get('status') === 'answered';
  // Deleted in another tab meanwhile: there is nothing left to mark.
  if (!(await getMessage(id))) redirect(`${PAGE}?done=gone`);
  await markMessage(id, answered ? 'answered' : 'open');
  revalidatePath(PAGE);
  redirect(answered ? `${PAGE}?done=answered` : `${PAGE}/${id}`);
}

export async function deleteMessage(form: FormData) {
  await mustCan('inbox');
  await removeMessage(String(form.get('id') ?? ''));
  revalidatePath(PAGE);
  redirect(`${PAGE}?done=deleted`);
}
