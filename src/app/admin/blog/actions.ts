'use server';

import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { can, getAdmin, mustCan } from '@/lib/admin';
import { checkPost, cleanPost, isReady } from '@/lib/blog/article';
import { BLOG_TAG, getArticle, listArticles, putArticle, removeArticle, safeId, unpublishArticle } from '@/lib/blog/store';

const PAGE = '/admin/blog';

/** Every page that shows the list of articles, so a change is on the website at once. */
function refreshWebsite() {
  updateTag(BLOG_TAG);
  revalidatePath('/blog');
  revalidatePath('/blog/[slug]', 'page');
  revalidatePath('/blog/author/[id]', 'page');
  revalidatePath('/about');
  revalidatePath('/sitemap.xml');
  revalidatePath('/llms.txt');
}

export type Saved = { ok: true; version: number; live: boolean; slug: string } | { ok: false; message: string };

/**
 * Saves an article as a draft, or puts it on the website. `version` is the one
 * the editor opened, so two people cannot quietly overwrite each other.
 */
export async function saveArticle(id: string, version: number, value: unknown, publish: boolean): Promise<Saved> {
  const me = await getAdmin();
  if (!me) return { ok: false, message: 'You have been signed out. Sign in again in another tab, then save.' };
  if (!can(me, 'blog', 'edit')) return { ok: false, message: 'Your account can view the blog but not change it. Ask the owner for edit permission.' };
  if (!safeId(id)) return { ok: false, message: 'This page has a wrong address. Go back to Blog and open the article again.' };
  try {
    const articles = await listArticles();
    const held = articles.find((a) => a.id === id);
    if (held && held.version !== version) return { ok: false, message: 'This article was changed somewhere else since you opened it. Copy your changes, reload the page and add them again.' };

    const post = cleanPost(value);
    // People may already have the link, so a published address stays.
    if (held?.live) post.slug = held.live.post.slug;
    if (publish) {
      const others = articles.filter((a) => a.id !== id && a.live).map((a) => a.live!.post.slug);
      const checks = checkPost(post, others);
      if (!isReady(checks)) return { ok: false, message: checks.find((c) => c.required && !c.ok)!.hint };
    }
    const saved = await putArticle(id, post, publish ? 'live' : 'draft');
    if (publish) refreshWebsite();
    return { ok: true, version: saved, live: publish || !!held?.live, slug: post.slug };
  } catch (err) {
    console.error('blog: could not save —', err instanceof Error ? err.message : err);
    return { ok: false, message: 'It could not be saved. Your text is still here, so try again in a moment.' };
  }
}

async function change(form: FormData, act: (id: string) => Promise<void>, done: string) {
  await mustCan('blog');
  const id = String(form.get('id') ?? '');
  let result = done;
  try {
    if (await getArticle(id)) await act(id);
    refreshWebsite();
  } catch (err) {
    console.error('blog: could not change —', err instanceof Error ? err.message : err);
    result = 'failed';
  }
  revalidatePath(PAGE);
  redirect(`${PAGE}?done=${result}`);
}

export async function unpublish(form: FormData) {
  await change(form, unpublishArticle, 'unpublished');
}

export async function deleteArticle(form: FormData) {
  await change(form, removeArticle, 'deleted');
}
