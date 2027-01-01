'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { hexToRgb, luminance, rgbToHex, type RGB } from '@/lib/audit/color';
import type { PaletteScan, SiteColour } from '@/lib/tools/palette-scan';
import { SafePairs } from './SafePairs';

/*
 * The free image colour picker on /image-color-picker. An image goes in
 * (upload, drop or paste), a palette of 3 to 10 colours comes out, each tied to
 * a point on the image that can be dragged to pick a different colour.
 *
 * An uploaded image is read in the browser and never leaves the visitor's
 * device. A website address goes to /api/tools/palette instead, which returns a
 * picture of the page's top and the colours its styles use, pinned to where.
 */

type Pick = { fx: number; fy: number; rgb: RGB; roles?: SiteColour['roles'] };

const ROLE_LABEL: Record<SiteColour['roles'][number], string> = { background: 'background', text: 'text', border: 'border', icon: 'icon' };

const MIN = 3;
const MAX = 10;
const SAMPLE_W = 480; // the canvas the colours are read from

/* ------------------------------------------------------------ the maths */

/** A small seeded random, so the same image always gives the same palette. */
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dist2 = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/**
 * k-means over a sample of the pixels, seeded with k-means++. Each colour is
 * then moved to the real pixel nearest its cluster's centre, so every swatch
 * is a colour that is actually in the image, at a point that can be shown.
 */
function extract(img: ImageData, k: number): Pick[] {
  const { data, width, height } = img;
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 5000)));
  const pts: { rgb: RGB; x: number; y: number }[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      pts.push({ rgb: [data[i], data[i + 1], data[i + 2]], x, y });
    }
  }
  if (pts.length === 0) return [];
  k = Math.min(k, pts.length);

  const rand = seeded(pts.length * 31 + k);
  const centres: RGB[] = [pts[Math.floor(rand() * pts.length)].rgb];
  while (centres.length < k) {
    const d = pts.map((p) => Math.min(...centres.map((c) => dist2(p.rgb, c))));
    const total = d.reduce((a, b) => a + b, 0);
    let r = rand() * total;
    let idx = 0;
    while (idx < d.length - 1 && (r -= d[idx]) > 0) idx += 1;
    centres.push(pts[idx].rgb);
  }

  const assign = new Array<number>(pts.length).fill(0);
  for (let iter = 0; iter < 12; iter += 1) {
    pts.forEach((p, i) => {
      let best = 0;
      let bd = Infinity;
      centres.forEach((c, j) => {
        const dd = dist2(p.rgb, c);
        if (dd < bd) {
          bd = dd;
          best = j;
        }
      });
      assign[i] = best;
    });
    const sums = centres.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      const s = sums[assign[i]];
      s[0] += p.rgb[0];
      s[1] += p.rgb[1];
      s[2] += p.rgb[2];
      s[3] += 1;
    });
    sums.forEach((s, j) => {
      if (s[3]) centres[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
  }

  const size = centres.map((_, j) => assign.filter((a) => a === j).length);
  return centres
    .map((c, j) => {
      let best = pts[0];
      let bd = Infinity;
      pts.forEach((p, i) => {
        if (assign[i] !== j) return;
        const dd = dist2(p.rgb, c);
        if (dd < bd) {
          bd = dd;
          best = p;
        }
      });
      return { pick: { fx: (best.x + 0.5) / width, fy: (best.y + 0.5) / height, rgb: best.rgb }, size: size[j] };
    })
    .filter((x) => x.size > 0)
    .sort((a, b) => b.size - a.size)
    .map((x) => x.pick);
}

/** The colour under a point, averaged over 3×3 pixels so one stray pixel doesn't decide it. */
function sampleAt(img: ImageData, fx: number, fy: number): RGB {
  const cx = Math.min(img.width - 1, Math.max(0, Math.floor(fx * img.width)));
  const cy = Math.min(img.height - 1, Math.max(0, Math.floor(fy * img.height)));
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = cy - 1; y <= cy + 1; y += 1) {
    for (let x = cx - 1; x <= cx + 1; x += 1) {
      if (x < 0 || y < 0 || x >= img.width || y >= img.height) continue;
      const i = (y * img.width + x) * 4;
      r += img.data[i];
      g += img.data[i + 1];
      b += img.data[i + 2];
      n += 1;
    }
  }
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

/** The picture shown before anyone uploads one: soft colour fields, drawn here so there is no file to load. */
function defaultImage(): string {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 640;
  const x = c.getContext('2d')!;
  x.fillStyle = '#FFE8C2';
  x.fillRect(0, 0, 960, 640);
  const blob = (cx: number, cy: number, r: number, col: string) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col);
    g.addColorStop(0.4, col);
    g.addColorStop(1, col + '00');
    x.fillStyle = g;
    x.fillRect(0, 0, 960, 640);
  };
  blob(150, 130, 330, '#FF5A3C');
  blob(820, 110, 320, '#00A6A6');
  blob(500, 330, 230, '#FFC531');
  blob(120, 560, 300, '#1D3557');
  blob(850, 560, 330, '#7B2FBE');
  blob(500, 650, 220, '#FF8FB1');
  return c.toDataURL('image/png');
}

const hex = (c: RGB) => rgbToHex(c).toUpperCase();

/* -------------------------------------------------------------- the tool */

export function ImageColorPicker() {
  const [src, setSrc] = useState<string | null>(null);
  const [count, setCount] = useState(5);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const pixels = useRef<ImageData | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragging = useRef<number | null>(null);
  // Set while the image is a website's: its own colours stand in for the extracted ones.
  const siteColours = useRef<SiteColour[] | null>(null);
  const [site, setSite] = useState<{ url: string; host: string } | null>(null);
  const [siteUrl, setSiteUrl] = useState('');
  const [siteBusy, setSiteBusy] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);

  const palette = useCallback((img: ImageData, k: number): Pick[] => {
    const own = siteColours.current;
    if (!own) return extract(img, k);
    return own.slice(0, k).map((c) => ({ fx: c.fx, fy: c.fy, rgb: hexToRgb(c.hex) ?? [0, 0, 0], roles: c.roles }));
  }, []);

  useEffect(() => setSrc(defaultImage()), []);

  // Read the image into a canvas once; every colour after that comes from it.
  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => {
      const w = Math.min(SAMPLE_W, img.naturalWidth);
      const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, w, h);
      pixels.current = ctx.getImageData(0, 0, w, h);
      setPicks(palette(pixels.current, count));
      setActive(0);
    };
    img.onerror = () => setError('That file could not be read as an image. Try a JPG, PNG or WebP.');
    img.src = src;
    // count is applied by its own effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    if (pixels.current) setPicks(palette(pixels.current, count));
  }, [count, palette]);

  const load = useCallback((file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('That file is not an image. Try a JPG, PNG or WebP.');
      return;
    }
    setError(null);
    siteColours.current = null;
    setSite(null);
    setSrc((old) => {
      if (old?.startsWith('blob:')) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
  }, []);

  // Paste an image from the clipboard anywhere on the page.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      if (item) load(item.getAsFile());
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [load]);

  const move = (i: number, fx: number, fy: number) => {
    if (!pixels.current) return;
    const x = Math.min(1, Math.max(0, fx));
    const y = Math.min(1, Math.max(0, fy));
    const rgb = sampleAt(pixels.current, x, y);
    setPicks((ps) => ps.map((p, j) => (j === i ? { fx: x, fy: y, rgb } : p)));
  };

  const fromSite = async (e: FormEvent) => {
    e.preventDefault();
    if (!siteUrl.trim() || siteBusy) return;
    setSiteBusy(true);
    setSiteError(null);
    try {
      const res = await fetch('/api/tools/palette', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: siteUrl.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSiteError(data.error ?? 'That website could not be read. Please try again.');
        return;
      }
      const scan = data as PaletteScan;
      if (scan.colours.length === 0) {
        setSiteError('No colours could be read from that page. Try another page, or upload a screenshot.');
        return;
      }
      siteColours.current = scan.colours;
      setSite({ url: scan.url, host: new URL(scan.url).hostname.replace(/^www\./, '') });
      setError(null);
      setCount(Math.min(MAX, scan.colours.length));
      setSrc((old) => {
        if (old?.startsWith('blob:')) URL.revokeObjectURL(old);
        return scan.image;
      });
    } catch {
      setSiteError('The request could not reach our server. Check your connection and try again.');
    } finally {
      setSiteBusy(false);
    }
  };

  const fromPointer = (e: PointerEvent) => {
    const r = frame.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const;
  };

  const onKey = (i: number) => (e: KeyboardEvent) => {
    const d = e.shiftKey ? 0.05 : 0.01;
    const p = picks[i];
    const moves: Record<string, [number, number]> = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    move(i, p.fx + m[0], p.fy + m[1]);
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied((c) => (c === what ? null : c)), 1800);
    } catch {
      /* Clipboard blocked: the codes are on screen to copy by hand. */
    }
  };

  const hexes = picks.map((p) => hex(p.rgb));
  const maxCount = siteColours.current ? Math.min(MAX, siteColours.current.length) : MAX;
  const minCount = Math.min(MIN, maxCount);
  const byLight = [...picks].sort((a, b) => luminance(a.rgb) - luminance(b.rgb));
  const contrastHref =
    byLight.length > 1 ? `/color-contrast-checker?fg=${hex(byLight[0].rgb).slice(1)}&bg=${hex(byLight[byLight.length - 1].rgb).slice(1)}` : '/color-contrast-checker';

  const stepBtn = {
    width: 32,
    height: 32,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--border-strong)',
    borderRadius: 4,
    background: 'var(--surface)',
    color: 'var(--ink)',
    font: '600 16px/1 var(--font-sans)',
    cursor: 'pointer',
  } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div data-picker-grid style={{ display: 'grid', gap: 24, alignItems: 'start' }}>
        {/* palette and actions */}
        <div style={{ padding: 24, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span id="palette-label" style={{ font: '500 14px/20px var(--font-sans)', color: 'var(--ink)' }}>
              Palette · {picks.length} colours
            </span>
            <span style={{ display: 'inline-flex', gap: 6 }}>
              <button
                type="button"
                aria-label="One colour fewer"
                disabled={count <= minCount}
                onClick={() => setCount((c) => Math.max(minCount, c - 1))}
                style={{ ...stepBtn, opacity: count <= minCount ? 0.4 : 1 }}
              >
                −
              </button>
              <button
                type="button"
                aria-label="One colour more"
                disabled={count >= maxCount}
                onClick={() => setCount((c) => Math.min(maxCount, c + 1))}
                style={{ ...stepBtn, opacity: count >= maxCount ? 0.4 : 1 }}
              >
                +
              </button>
            </span>
          </div>

          <div role="group" aria-labelledby="palette-label" style={{ display: 'flex', height: 72, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
            {picks.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setActive(i);
                  copy(hex(p.rgb), `swatch-${i}`);
                }}
                aria-label={`Colour ${i + 1}, ${hex(p.rgb)}. Copy`}
                style={{
                  flex: 1,
                  minWidth: 0,
                  border: 'none',
                  padding: 0,
                  background: hex(p.rgb),
                  cursor: 'pointer',
                  translate: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {(i === active || copied === `swatch-${i}`) && (
                  <span style={{ font: '700 11px/14px var(--font-sans)', color: luminance(p.rgb) > 0.4 ? '#111' : '#fff' }}>{copied === `swatch-${i}` ? 'Copied' : '●'}</span>
                )}
              </button>
            ))}
          </div>

          {site && (
            <p style={{ margin: 0, font: '400 14px/20px var(--font-sans)', color: 'var(--ink-secondary)' }}>
              The colours <strong style={{ color: 'var(--ink)' }}>{site.host}</strong> paints on the top of its page, most used first. Colours in photos and gradients are not in
              the styles: drag a circle onto them.
            </p>
          )}

          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
            {picks.map((p, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => copy(hex(p.rgb), `code-${i}`)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 8px',
                    border: `1px solid ${i === active ? 'var(--ink)' : 'var(--border)'}`,
                    borderRadius: 4,
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    font: '500 13px/18px var(--font-sans)',
                    cursor: 'pointer',
                  }}
                >
                  <span aria-hidden="true" style={{ flex: 'none', width: 14, height: 14, borderRadius: 3, background: hex(p.rgb), border: '1px solid rgba(0,0,0,0.12)' }} />
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
                    {copied === `code-${i}` ? 'Copied' : hex(p.rgb)}
                    {p.roles && p.roles.length > 0 && (
                      <span
                        style={{
                          font: '400 11px/14px var(--font-sans)',
                          color: 'var(--ink-muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '100%',
                        }}
                      >
                        {p.roles.map((r) => ROLE_LABEL[r]).join(', ')}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                load(e.target.files?.[0]);
                e.target.value = '';
              }}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              style={{
                minHeight: 48,
                border: '1px solid var(--border-strong)',
                borderRadius: 4,
                background: 'var(--surface)',
                color: 'var(--ink)',
                font: '600 15px/20px var(--font-sans)',
                cursor: 'pointer',
              }}
            >
              Upload an image
            </button>
            <form onSubmit={fromSite} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="palette-url" style={{ font: '500 13px/18px var(--font-sans)', color: 'var(--ink-secondary)' }}>
                Or get the colours a website uses
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="palette-url"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  placeholder="yourwebsite.com"
                  value={siteUrl}
                  onChange={(e) => setSiteUrl(e.target.value)}
                  aria-describedby="palette-url-hint"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 48,
                    padding: '0 12px',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 4,
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    font: '400 16px/24px var(--font-sans)',
                  }}
                />
                <button
                  type="submit"
                  disabled={siteBusy}
                  style={{
                    flex: 'none',
                    minHeight: 48,
                    padding: '0 16px',
                    border: '1px solid var(--border-strong)',
                    borderRadius: 4,
                    background: 'var(--surface)',
                    color: 'var(--ink)',
                    font: '600 14px/20px var(--font-sans)',
                    cursor: siteBusy ? 'wait' : 'pointer',
                    opacity: siteBusy ? 0.7 : 1,
                  }}
                >
                  {siteBusy ? 'Reading…' : 'Get colours'}
                </button>
              </div>
              <span id="palette-url-hint" aria-live="polite" style={{ font: '400 12px/16px var(--font-sans)', color: siteError ? 'var(--critical)' : 'var(--ink-muted)' }}>
                {siteError ?? (siteBusy ? 'Opening the page in a browser, about 10 seconds.' : 'We open the page and read the colours from its styles.')}
              </span>
            </form>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => copy(hexes.join(', '), 'all')}
                style={{ minHeight: 48, border: 'none', borderRadius: 4, background: 'var(--ink)', color: 'var(--bg)', font: '600 14px/20px var(--font-sans)', cursor: 'pointer' }}
              >
                {copied === 'all' ? 'Copied' : 'Copy hex codes'}
              </button>
              <button
                type="button"
                onClick={() => copy(`:root {\n${hexes.map((h, i) => `  --color-${i + 1}: ${h};`).join('\n')}\n}`, 'css')}
                style={{ minHeight: 48, border: 'none', borderRadius: 4, background: 'var(--ink)', color: 'var(--bg)', font: '600 14px/20px var(--font-sans)', cursor: 'pointer' }}
              >
                {copied === 'css' ? 'Copied' : 'Copy as CSS'}
              </button>
            </div>
            {site ? (
              <a
                href={`/color-contrast-checker?page=${encodeURIComponent(site.url)}`}
                style={{ font: '600 14px/20px var(--font-sans)', color: 'var(--accent-fg)', textUnderlineOffset: 3 }}
              >
                Check every text colour on {site.host} for contrast →
              </a>
            ) : (
              <a href={contrastHref} style={{ font: '600 14px/20px var(--font-sans)', color: 'var(--accent-fg)', textUnderlineOffset: 3 }}>
                Check the contrast of the darkest and lightest →
              </a>
            )}
          </div>

          {error && (
            <p role="alert" style={{ margin: 0, font: '400 14px/20px var(--font-sans)', color: 'var(--critical)' }}>
              {error}
            </p>
          )}
        </div>

        {/* image with pickers */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            load(e.dataTransfer.files?.[0]);
          }}
          style={{
            padding: 16,
            minHeight: 320,
            background: 'var(--bg-subtle)',
            border: `1px ${dragOver ? 'dashed var(--blue)' : 'solid var(--border)'}`,
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          {src && (
            <div ref={frame} style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', lineHeight: 0, touchAction: 'none' }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a local blob or data URL, nothing to optimise */}
              <img
                src={src}
                alt={site ? `The top of ${site.host}, where the palette is taken from` : 'The image the palette is taken from'}
                draggable={false}
                style={{ display: 'block', maxWidth: '100%', maxHeight: 560, borderRadius: 4, userSelect: 'none' }}
              />
              {picks.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Picker ${i + 1}, ${hex(p.rgb)}. Arrow keys move it.`}
                  onFocus={() => setActive(i)}
                  onKeyDown={onKey(i)}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    dragging.current = i;
                    setActive(i);
                  }}
                  onPointerMove={(e) => {
                    if (dragging.current !== i) return;
                    const [fx, fy] = fromPointer(e);
                    move(i, fx, fy);
                  }}
                  onPointerUp={() => (dragging.current = null)}
                  style={{
                    position: 'absolute',
                    left: `${p.fx * 100}%`,
                    top: `${p.fy * 100}%`,
                    width: i === active ? 44 : 28,
                    height: i === active ? 44 : 28,
                    transform: 'translate(-50%, -50%)',
                    borderRadius: '50%',
                    border: '3px solid #fff',
                    boxShadow: '0 0 0 1px rgba(0,0,0,0.25), 0 2px 8px rgba(0,0,0,0.3)',
                    background: hex(p.rgb),
                    padding: 0,
                    cursor: 'grab',
                    touchAction: 'none',
                    translate: 'none',
                    transition: 'width 0.15s ease, height 0.15s ease',
                    zIndex: i === active ? 2 : 1,
                  }}
                />
              ))}
            </div>
          )}
          <p style={{ margin: 0, font: '400 13px/18px var(--font-sans)', color: 'var(--ink-muted)', textAlign: 'center' }}>
            {site
              ? `The top of ${site.host}. Drag the circles to pick other colours from it.`
              : 'Drag the circles to pick other colours. Drop or paste an image here. It stays on your device.'}
          </p>
        </div>
      </div>
      <SafePairs colours={picks.map((p) => p.rgb)} />
    </div>
  );
}
