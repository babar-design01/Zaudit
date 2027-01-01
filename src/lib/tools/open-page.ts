import type { Page } from 'playwright-core';
import { browser, gotoLoader, newContext } from '@/lib/audit/browser';
import { assertPublicUrl } from '@/lib/audit/net';

/*
 * What the free website tools share: open one public page in the audit's own
 * browser, let it settle as a visitor would see it, hand it over, and close it.
 */

export class ScanError extends Error {}

export async function withPage<T>(raw: string, use: (page: Page, url: string) => Promise<T>): Promise<T> {
  const url = (await assertPublicUrl(raw)).toString();
  const b = await browser();
  if (!b) throw new ScanError('The page could not be opened right now. Please try again in a minute.');
  const context = await newContext(b);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(25_000);
    await page.addInitScript({ content: 'window.__name = (f) => f;' });
    const status = await gotoLoader(url)(page);
    if (status === 401 || status === 403 || status === 429) {
      throw new ScanError(`This site turned our visit away (${status}). Some sites block automated checks; try another page or site.`);
    }
    if (status && status >= 400) throw new ScanError(`The page answered with an error (${status}). Check the address and try again.`);
    await page.waitForLoadState('networkidle', { timeout: 4_000 }).catch(() => {});
    // Scroll through once so lazy content is there, as the audit does, then back up.
    await page.evaluate(async () => {
      const step = window.innerHeight * 2;
      for (let y = 0; y < document.body.scrollHeight && y < 12_000; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 70));
      }
      window.scrollTo(0, 0);
    });
    // Scroll-driven animations would leave content below the fold at opacity 0.
    await page.addStyleTag({ content: '*, *::before, *::after { animation-timeline: auto !important; }' }).catch(() => {});
    await page.waitForTimeout(150);
    // Fade-ins start from transparent; show everything at its last frame, as a
    // visitor sees it once it has settled. Endless ones can't finish and are left.
    await page
      .evaluate(() => {
        for (const an of document.getAnimations()) {
          try {
            an.finish();
          } catch {
            /* an endless animation */
          }
        }
      })
      .catch(() => {});
    await page.waitForTimeout(100);
    return await use(page, url);
  } finally {
    await context.close().catch(() => {});
  }
}

/**
 * The free tools run a real browser per use, so each holds a visitor to a few
 * pages an hour, and answers a page asked for in the last ten minutes from memory.
 * In memory per server instance: a speed bump, not a wall.
 */
export function freeToolGuard<T>(perHour: number) {
  const HOUR = 60 * 60_000;
  const FRESH = 10 * 60_000;
  const hits = new Map<string, number[]>();
  const cache = new Map<string, { at: number; value: T }>();
  return {
    key: (raw: string) =>
      raw
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/$/, ''),
    cached(key: string): T | null {
      const hit = cache.get(key);
      return hit && Date.now() - hit.at < FRESH ? hit.value : null;
    },
    remember(key: string, value: T) {
      cache.set(key, { at: Date.now(), value });
      if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    },
    limited(request: Request): boolean {
      const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0] || 'local';
      const now = Date.now();
      const recent = (hits.get(ip) ?? []).filter((t) => now - t < HOUR);
      if (recent.length >= perHour) return true;
      recent.push(now);
      hits.set(ip, recent);
      if (hits.size > 5000) hits.delete(hits.keys().next().value as string);
      return false;
    },
  };
}
