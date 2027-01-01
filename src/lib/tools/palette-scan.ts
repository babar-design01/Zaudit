import sharp from 'sharp';
import { deltaE, parseColor, rgbToHex, type RGB } from '@/lib/audit/color';
import { withPage } from '@/lib/tools/open-page';

/*
 * "From a website" on the free image colour picker. Loads one page in the
 * audit's browser, reads the colours its styles actually paint on the top of the
 * page (backgrounds, text, borders, icon fills) and returns them with a picture
 * of that part of the page, each colour pinned to a spot where it is used.
 */

export type SiteColourRole = 'background' | 'text' | 'border' | 'icon';

export type SiteColour = {
  hex: string;
  /** Where on the picture it is used, as fractions of its width and height. */
  fx: number;
  fy: number;
  roles: SiteColourRole[];
  /** Share of the measured use, 0 to 1. */
  share: number;
};

export type PaletteScan = { url: string; image: string; colours: SiteColour[] };

type Use = { c: string; w: number; x: number; y: number; role: SiteColourRole };

const CLIP_MAX = 1800; // how far down the page the picture and colours go
const KEEP = 10;

/** Runs in the page. Serialised, so it can use nothing from this module. */
function collect(clipH: number): Use[] {
  const W = window.innerWidth;
  const out: Use[] = [];
  const solid = (c: string) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return false;
    const parts = m[1].split(/[ ,/]+/).filter(Boolean);
    return parts.length < 4 || Number(parts[3]) >= 0.6;
  };
  const clip = (r: DOMRect) => {
    const l = Math.max(0, r.left);
    const t = Math.max(0, r.top);
    const rr = Math.min(W, r.right);
    const b = Math.min(clipH, r.bottom);
    return rr > l && b > t ? { l, t, w: rr - l, h: b - t } : null;
  };
  const shown = (cs: CSSStyleDeclaration) => cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.1;

  // The page's own background, under everything.
  const rootBg = [document.documentElement, document.body].map((e) => getComputedStyle(e).backgroundColor).find(solid) ?? 'rgb(255, 255, 255)';
  out.push({ c: rootBg, w: Math.sqrt(W * clipH), x: 4, y: 4, role: 'background' });

  for (const el of Array.from(document.body.querySelectorAll('*'))) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const v = clip(r);
    if (!v) continue;
    const cs = getComputedStyle(el);
    if (!shown(cs)) continue;
    const cx = v.l + v.w / 2;
    const cy = v.t + v.h / 2;

    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) {
      if (cs.fill && solid(cs.fill) && cs.fill !== 'none') out.push({ c: cs.fill, w: Math.sqrt(v.w * v.h) * 0.6, x: cx, y: cy, role: 'icon' });
      continue;
    }
    if (solid(cs.backgroundColor)) out.push({ c: cs.backgroundColor, w: Math.sqrt(v.w * v.h), x: v.l + Math.min(6, v.w / 2), y: v.t + Math.min(6, v.h / 2), role: 'background' });
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (bw >= 1 && cs.borderTopStyle !== 'none' && solid(cs.borderTopColor)) {
      out.push({ c: cs.borderTopColor, w: Math.sqrt(2 * (v.w + v.h) * bw), x: cx, y: v.t + bw / 2, role: 'border' });
    }
    // Text this element paints itself, not its children's.
    let chars = 0;
    let first: Text | null = null;
    for (const n of Array.from(el.childNodes)) {
      if (n.nodeType === 3 && n.textContent && n.textContent.trim()) {
        chars += n.textContent.trim().length;
        first = first ?? (n as Text);
      }
    }
    if (chars && first && solid(cs.color)) {
      const range = document.createRange();
      range.selectNodeContents(first);
      const tr = range.getClientRects()[0];
      const fs = parseFloat(cs.fontSize) || 16;
      // A point on the first letter's stem, where the ink is, not the gap beside it.
      const tx = tr ? tr.left + Math.min(fs * 0.18, tr.width / 2) : cx;
      const ty = tr ? tr.top + tr.height * 0.55 : cy;
      if (ty > 0 && ty < clipH) out.push({ c: cs.color, w: Math.sqrt(chars * fs * fs * 0.6), x: tx, y: ty, role: 'text' });
    }
  }
  return out;
}

export async function scanPalette(raw: string): Promise<PaletteScan> {
  return withPage(raw, async (page, url) => {
    const vw = page.viewportSize()?.width ?? 1440;
    const clipH = Math.min(CLIP_MAX, Math.max(400, await page.evaluate(() => document.documentElement.scrollHeight)));
    if (clipH > (page.viewportSize()?.height ?? 900)) await page.setViewportSize({ width: vw, height: clipH });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    const uses = await page.evaluate(collect, clipH);
    const shot = await page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: vw, height: clipH }, animations: 'disabled', caret: 'hide' });
    const small = await sharp(shot).resize({ width: 960, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();

    // Merge colours a visitor could not tell apart, keeping the spot of the biggest use.
    type Group = { rgb: RGB; w: number; best: number; x: number; y: number; roles: Set<SiteColourRole> };
    const groups: Group[] = [];
    for (const u of uses) {
      const rgb = parseColor(u.c);
      if (!rgb || !Number.isFinite(u.w) || u.w <= 0) continue;
      const g = groups.find((gr) => deltaE(gr.rgb, rgb) < 4);
      if (g) {
        g.w += u.w;
        g.roles.add(u.role);
        if (u.w > g.best) Object.assign(g, { best: u.w, x: u.x, y: u.y });
      } else {
        groups.push({ rgb, w: u.w, best: u.w, x: u.x, y: u.y, roles: new Set([u.role]) });
      }
    }
    const total = groups.reduce((a, g) => a + g.w, 0) || 1;
    const order: SiteColourRole[] = ['background', 'text', 'border', 'icon'];
    const colours = groups
      .sort((a, b) => b.w - a.w)
      .slice(0, KEEP)
      .map((g) => ({
        hex: rgbToHex(g.rgb).toUpperCase(),
        fx: Math.min(0.995, Math.max(0.005, g.x / vw)),
        fy: Math.min(0.995, Math.max(0.005, g.y / clipH)),
        roles: order.filter((r) => g.roles.has(r)),
        share: Math.round((g.w / total) * 1000) / 1000,
      }));

    return { url, image: `data:image/webp;base64,${small.toString('base64')}`, colours };
  });
}
