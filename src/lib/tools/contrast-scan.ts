import { createRequire } from 'node:module';
import { browser, gotoLoader, newContext } from '@/lib/audit/browser';
import { parseColor, rgbToHex, suggestColor } from '@/lib/audit/color';
import { assertPublicUrl } from '@/lib/audit/net';

/*
 * The "check a website" half of the free contrast checker. Loads one page in the
 * audit's own browser, runs only axe-core's colour-contrast rule (the rule the
 * audit's ACC-001 and ACC-002 read), and groups the text that fails by colour
 * pair, each with the nearest colour that passes.
 *
 * It is a small slice of the full audit on purpose: one rule, the first screen
 * and the rest of the page as loaded, no screenshots, no score.
 */

export type ContrastPair = {
  fg: string;
  bg: string;
  ratio: number;
  /** 4.5 for normal text, 3 for large. */
  needs: number;
  count: number;
  /** A few of the failing texts, as they read on the page. */
  examples: string[];
  fix: { hex: string; ratio: number };
};

export type ContrastScan = {
  url: string;
  checked: number;
  failing: number;
  /** Text on an image or gradient, which can't be measured from the styles. */
  unmeasured: number;
  pairs: ContrastPair[];
};

type RawNode = { fg: string | null; bg: string | null; ratio: number; expected: string; text: string; skip: boolean };
type RawScan = { violations: RawNode[]; passes: number; incomplete: number };

let axeSource: string | null = null;
function axe(): string {
  if (!axeSource) axeSource = (createRequire(import.meta.url)('axe-core') as { source: string }).source;
  return axeSource;
}

/** Runs in the page. Serialised, so it can use nothing from this module. */
async function runContrast(): Promise<RawScan> {
  const w = window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<any> } };
  // No resultTypes: it would cut the passes down to one node, and the count of what was checked is shown.
  const res = await w.axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } });
  const pick = (n: any): RawNode => {
    const checks = [...(n.any || []), ...(n.all || []), ...(n.none || [])];
    const data = checks.find((c: any) => c.data && typeof c.data === 'object')?.data ?? {};
    let el: Element | null = null;
    try {
      el = typeof n.target?.[0] === 'string' ? document.querySelector(n.target[0]) : null;
    } catch {
      el = null;
    }
    // Logos and hidden text are exempt from the rule, as the audit treats them.
    let skip = false;
    for (let a: Element | null = el, d = 0; a && d < 6; a = a.parentElement, d += 1) {
      const sig = [a.id, a.getAttribute('class'), a.getAttribute('aria-label'), a.getAttribute('alt')].filter(Boolean).join(' ');
      if (/logo|brand|wordmark/i.test(sig) || a.getAttribute('aria-hidden') === 'true') skip = true;
    }
    const text = (el?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return { fg: data.fgColor ?? null, bg: data.bgColor ?? null, ratio: Number(data.contrastRatio), expected: String(data.expectedContrastRatio ?? ''), text, skip };
  };
  const v = res.violations.find((r: any) => r.id === 'color-contrast');
  const i = res.incomplete.find((r: any) => r.id === 'color-contrast');
  const p = res.passes.find((r: any) => r.id === 'color-contrast');
  return { violations: (v?.nodes ?? []).map(pick), passes: p?.nodes.length ?? 0, incomplete: i?.nodes.length ?? 0 };
}

export class ScanError extends Error {}

export async function scanContrast(raw: string): Promise<ContrastScan> {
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
    // Scroll-driven animations would leave text below the fold at opacity 0.
    await page.addStyleTag({ content: '*, *::before, *::after { animation-timeline: auto !important; }' }).catch(() => {});
    await page.waitForTimeout(150);
    // Fade-ins start from transparent; measure every piece of text at its last
    // frame, as a visitor sees it once it has settled. Endless ones can't finish and are left.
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
    await page.addScriptTag({ content: axe() });
    const scan = await page.evaluate(runContrast);

    const groups = new Map<string, ContrastPair>();
    let failing = 0;
    for (const n of scan.violations) {
      if (n.skip) continue;
      const fg = parseColor(n.fg);
      const bg = parseColor(n.bg);
      if (!fg || !bg || !Number.isFinite(n.ratio)) continue;
      failing += 1;
      const needs = n.expected.startsWith('3') ? 3 : 4.5;
      const key = `${rgbToHex(fg)}|${rgbToHex(bg)}|${needs}`;
      const g = groups.get(key);
      if (g) {
        g.count += 1;
        if (n.text && g.examples.length < 3 && !g.examples.includes(n.text)) g.examples.push(n.text);
      } else {
        const s = suggestColor(fg, bg, needs);
        groups.set(key, {
          fg: rgbToHex(fg).toUpperCase(),
          bg: rgbToHex(bg).toUpperCase(),
          ratio: Math.round(n.ratio * 100) / 100,
          needs,
          count: 1,
          examples: n.text ? [n.text] : [],
          fix: { hex: s.hex.toUpperCase(), ratio: s.ratio },
        });
      }
    }

    return {
      url,
      checked: scan.passes + scan.violations.length,
      failing,
      unmeasured: scan.incomplete,
      pairs: [...groups.values()].sort((a, b) => b.count - a.count || a.ratio - b.ratio).slice(0, 30),
    };
  } finally {
    await context.close().catch(() => {});
  }
}
