'use client';

import { useEffect, useId, useState } from 'react';
import { parseColor, ratio, rgbToHex, suggestColor, type RGB } from '@/lib/audit/color';
import { WebsiteContrast } from './WebsiteContrast';

/*
 * The free contrast checker on /color-contrast-checker: two colours in, the
 * WCAG ratio out, with a live preview. The maths is the module the audit's own
 * contrast rules use (lib/audit/color.ts), so the two never disagree.
 * The colours are kept in the address (?fg=…&bg=…) so a result can be shared.
 */

const DEFAULT_FG = '#112A46';
const DEFAULT_BG = '#ACC8E5';

const read = (t: string) => parseColor(t.startsWith('#') || t.startsWith('rgb') ? t : `#${t}`);

function fromUrl(key: string): string | null {
  const v = new URLSearchParams(window.location.search).get(key);
  const c = v ? read(v) : null;
  return c ? rgbToHex(c).toUpperCase() : null;
}

/** The verdict and its tint, from the ratio. */
function grade(r: number) {
  if (r >= 7) return { word: 'Very good', bg: '#E3F6E8', fg: '#1B5E30' };
  if (r >= 4.5) return { word: 'Good', bg: '#E3F6E8', fg: '#1B5E30' };
  if (r >= 3) return { word: 'Large text only', bg: '#FFF3DC', fg: '#7A4A00' };
  return { word: 'Poor', bg: '#FDE8E8', fg: '#9B2226' };
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const id = useId();
  const [text, setText] = useState(value);
  // Follow changes made elsewhere (the picker, "use this colour"), not the half-typed value.
  // A short code typed on the way to a long one (#9CA → #9CA3AF) already means
  // this value, so it is left alone.
  useEffect(() => {
    setText((t) => {
      const c = read(t);
      return c && rgbToHex(c).toUpperCase() === value ? t : value;
    });
  }, [value]);
  const valid = !!read(text);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        flex: '1 1 180px',
        minWidth: 0,
      }}
    >
      <label htmlFor={id} style={{ font: '500 14px/20px var(--font-sans)', color: 'var(--ink)' }}>
        {label}
      </label>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '4px 6px 4px 14px',
          background: 'var(--surface)',
          border: `1px solid ${valid ? 'var(--border-strong)' : 'var(--critical)'}`,
          borderRadius: 6,
        }}
      >
        <input
          id={id}
          type="text"
          value={text}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!valid}
          onChange={(e) => {
            setText(e.target.value);
            const c = read(e.target.value);
            if (c) onChange(rgbToHex(c).toUpperCase());
          }}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 40,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--ink)',
            font: '400 16px/24px var(--font-sans)',
            textTransform: 'uppercase',
          }}
        />
        {/* The swatch is the colour picker. */}
        <label
          data-swatch
          style={{
            position: 'relative',
            flex: 'none',
            width: 32,
            height: 32,
            borderRadius: 4,
            background: value,
            border: '1px solid rgba(0,0,0,0.12)',
            cursor: 'pointer',
          }}
        >
          <input
            type="color"
            aria-label={`${label}: pick a colour`}
            value={value.toLowerCase()}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0,
              cursor: 'pointer',
            }}
          />
        </label>
      </div>
    </div>
  );
}

export function ContrastChecker() {
  const [fg, setFg] = useState(DEFAULT_FG);
  const [bg, setBg] = useState(DEFAULT_BG);
  const [mode, setMode] = useState<'colours' | 'page'>('colours');
  const [pageUrl, setPageUrl] = useState('');

  // Read a shared link once, after hydration, so server and client render the same first frame.
  useEffect(() => {
    const f = fromUrl('fg');
    const b = fromUrl('bg');
    if (f) setFg(f);
    if (b) setBg(b);
    // ?page= comes from the other tools: open "A whole page" with the address filled in.
    const page = new URLSearchParams(window.location.search).get('page');
    if (page) {
      setPageUrl(page.slice(0, 2000));
      setMode('page');
    }
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('fg', fg.replace('#', ''));
    url.searchParams.set('bg', bg.replace('#', ''));
    window.history.replaceState(null, '', url);
  }, [fg, bg]);

  const f = parseColor(fg) as RGB;
  const b = parseColor(bg) as RGB;
  const r = ratio(f, b);
  const g = grade(r);
  const fix = r < 4.5 ? suggestColor(f, b, 4.5) : null;

  const level = (aa: number, aaa: number) => (r >= aaa ? 'AAA' : r >= aa ? 'AA' : 'Fail');

  const sentence =
    r >= 7
      ? 'Great contrast for text of any size.'
      : r >= 4.5
        ? 'Good contrast for normal text, and great for large text (24px, or 18.66px bold).'
        : r >= 3
          ? 'Too low for normal text. It passes only for large text (24px, or 18.66px bold), icons and borders.'
          : 'Too low for any text. Most visitors will struggle to read it.';

  const tab = (id: 'colours' | 'page', label: string) => (
    <button
      type="button"
      role="tab"
      id={`tab-${id}`}
      aria-selected={mode === id}
      aria-controls={`panel-${id}`}
      onClick={() => setMode(id)}
      style={{
        minHeight: 40,
        padding: '0 18px',
        border: 'none',
        borderRadius: 4,
        background: mode === id ? 'var(--surface)' : 'transparent',
        boxShadow: mode === id ? '0 1px 3px rgba(0,0,0,0.12)' : 'none',
        color: mode === id ? 'var(--ink)' : 'var(--ink-secondary)',
        font: '600 14px/20px var(--font-sans)',
        cursor: 'pointer',
        translate: 'none',
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        role="tablist"
        aria-label="What to check"
        style={{
          alignSelf: 'flex-start',
          display: 'inline-flex',
          gap: 4,
          padding: 4,
          borderRadius: 6,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border)',
        }}
      >
        {tab('colours', 'Two colours')}
        {tab('page', 'A whole page')}
      </div>

      <div role="tabpanel" id="panel-page" aria-labelledby="tab-page" hidden={mode !== 'page'}>
        <WebsiteContrast
          initialUrl={pageUrl}
          onOpenPair={(f, b) => {
            setFg(f);
            setBg(b);
            setMode('colours');
          }}
        />
      </div>

      <div
        role="tabpanel"
        id="panel-colours"
        aria-labelledby="tab-colours"
        hidden={mode !== 'colours'}
        style={{
          display: mode === 'colours' ? 'grid' : 'none',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
          gap: 24,
        }}
      >
        {/* controls and result */}
        <div
          style={{
            padding: 24,
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            <ColorField label="Text colour" value={fg} onChange={setFg} />
            <ColorField label="Background colour" value={bg} onChange={setBg} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span
              style={{
                font: '500 14px/20px var(--font-sans)',
                color: 'var(--ink)',
              }}
            >
              Contrast
            </span>
            <div
              aria-live="polite"
              style={{
                borderRadius: 6,
                overflow: 'hidden',
                background: g.bg,
                color: g.fg,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  padding: '20px 24px',
                }}
              >
                <span
                  style={{
                    font: '600 clamp(44px, 5vw, 56px)/1 var(--font-sans)',
                    letterSpacing: '-0.03em',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {r.toFixed(2)}
                  <span
                    style={{
                      fontSize: '0.45em',
                      fontWeight: 500,
                      opacity: 0.75,
                    }}
                  >
                    :1
                  </span>
                </span>
                <span
                  style={{
                    font: '600 16px/22px var(--font-sans)',
                    textAlign: 'right',
                  }}
                >
                  {g.word}
                </span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 2,
                  borderTop: '2px solid var(--bg-subtle)',
                }}
              >
                {[
                  ['Normal text', level(4.5, 7)],
                  ['Large text', level(3, 4.5)],
                ].map(([label, lvl], i) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '12px 16px 12px 24px',
                      borderLeft: i ? '2px solid var(--bg-subtle)' : undefined,
                    }}
                  >
                    <span style={{ font: '500 14px/20px var(--font-sans)' }}>{label}</span>
                    <span style={{ font: '700 13px/18px var(--font-sans)' }}>{lvl === 'Fail' ? '✕ Fail' : `✓ ${lvl}`}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              font: '400 14px/22px var(--font-sans)',
              color: 'var(--ink-secondary)',
            }}
          >
            {sentence}{' '}
            {fix && (
              <button
                type="button"
                onClick={() => setFg(fix.hex.toUpperCase())}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  color: 'var(--accent-fg)',
                  font: 'inherit',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  textUnderlineOffset: 3,
                  cursor: 'pointer',
                }}
              >
                Use {fix.hex.toUpperCase()} instead ({fix.ratio.toFixed(2)}:1)
              </button>
            )}
          </p>
        </div>

        {/* preview */}
        <div
          role="group"
          aria-label="Preview"
          style={{
            minHeight: 340,
            padding: 'clamp(24px, 4vw, 48px)',
            background: bg,
            color: fg,
            border: '1px solid var(--border)',
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              font: '600 clamp(26px, 3vw, 34px)/1.15 var(--font-sans)',
              letterSpacing: '-0.02em',
            }}
          >
            Make the next step obvious
          </p>
          <p
            style={{
              margin: 0,
              maxWidth: 420,
              font: '400 16px/26px var(--font-sans)',
            }}
          >
            Body text at 16px. If this paragraph is hard to read here, it is hard to read on your site too.
          </p>
        </div>
      </div>
    </div>
  );
}
