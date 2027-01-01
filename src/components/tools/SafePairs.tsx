'use client';

import { ratio, rgbToHex, type RGB } from '@/lib/audit/color';

/*
 * Under the image colour picker: every palette colour as text on every other,
 * with its WCAG contrast, so the pairs that can carry text are plain before the
 * palette goes anywhere near a page. Each cell opens the pair in the contrast checker.
 */

const hex = (c: RGB) => rgbToHex(c).toUpperCase();

function grade(r: number): { label: string; note: string; pass: 'body' | 'large' | 'no' } {
  if (r >= 7) return { label: 'AAA', note: 'passes AAA for any text', pass: 'body' };
  if (r >= 4.5) return { label: 'AA', note: 'passes AA for any text', pass: 'body' };
  if (r >= 3) return { label: 'Large', note: 'passes AA for large text only', pass: 'large' };
  return { label: 'Fail', note: 'fails for text', pass: 'no' };
}

export function SafePairs({ colours }: { colours: RGB[] }) {
  // Unique colours only: two pickers on the same colour would fill the grid with 1:1s.
  const list = colours.filter((c, i) => colours.findIndex((d) => hex(d) === hex(c)) === i);
  if (list.length < 2) return null;

  let body = 0;
  let large = 0;
  let total = 0;
  list.forEach((fg, i) =>
    list.forEach((bg, j) => {
      if (i === j) return;
      total += 1;
      const g = grade(ratio(fg, bg)).pass;
      if (g === 'body') body += 1;
      else if (g === 'large') large += 1;
    }),
  );

  const cell = 64;

  return (
    <section
      aria-labelledby="pairs-h"
      style={{ padding: 24, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <h2 id="pairs-h" style={{ margin: 0, font: '600 20px/28px var(--font-sans)', letterSpacing: '-0.01em', color: 'var(--ink)' }}>
          Which colours can you use for text?
        </h2>
        <p style={{ margin: 0, font: '400 15px/24px var(--font-sans)', color: 'var(--ink-secondary)', maxWidth: 760 }}>
          <strong style={{ color: 'var(--ink)' }}>
            {body} of {total}
          </strong>{' '}
          pairs are readable as body text (4.5:1).
          {large > 0 && <> {large} more only work for large text, 24px or 19px bold (3:1).</>} Each row is a text colour, each column a background. Select a pair to fine-tune it.
        </p>
      </div>

      <div style={{ overflowX: 'auto', margin: '0 -4px', padding: '0 4px 4px' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 4, font: '500 12px/16px var(--font-sans)', color: 'var(--ink)' }}>
          <caption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            Contrast of each palette colour as text on each other palette colour
          </caption>
          <thead>
            <tr>
              <td style={{ width: 96, font: '400 11px/14px var(--font-sans)', color: 'var(--ink-muted)', verticalAlign: 'bottom', paddingBottom: 4 }}>Text ↓ · Background →</td>
              {list.map((bg) => (
                <th key={hex(bg)} scope="col" style={{ width: cell, fontWeight: 500, textAlign: 'center', paddingBottom: 4 }}>
                  <span aria-hidden="true" style={{ display: 'block', height: 16, borderRadius: 3, background: hex(bg), border: '1px solid rgba(0,0,0,0.12)', marginBottom: 4 }} />
                  {hex(bg)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((fg, i) => (
              <tr key={hex(fg)}>
                <th scope="row" style={{ fontWeight: 500, textAlign: 'left', whiteSpace: 'nowrap', paddingRight: 4 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'inline-block',
                      width: 14,
                      height: 14,
                      borderRadius: 3,
                      background: hex(fg),
                      border: '1px solid rgba(0,0,0,0.12)',
                      verticalAlign: '-3px',
                      marginRight: 6,
                    }}
                  />
                  {hex(fg)}
                </th>
                {list.map((bg, j) => {
                  if (i === j)
                    return (
                      <td
                        key={hex(bg)}
                        aria-label="Same colour"
                        style={{ height: cell, borderRadius: 4, background: 'repeating-linear-gradient(135deg, transparent 0 6px, var(--border) 6px 7px)' }}
                      />
                    );
                  const r = ratio(fg, bg);
                  const g = grade(r);
                  return (
                    <td key={hex(bg)} style={{ padding: 0 }}>
                      <a
                        href={`/color-contrast-checker?fg=${hex(fg).slice(1)}&bg=${hex(bg).slice(1)}`}
                        aria-label={`${hex(fg)} text on ${hex(bg)}: ${r.toFixed(2)} to 1, ${g.note}. Open in the contrast checker`}
                        title={`${r.toFixed(2)}:1, ${g.note}`}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          width: cell,
                          height: cell,
                          borderRadius: 4,
                          overflow: 'hidden',
                          border: `1px solid ${g.pass === 'no' ? 'var(--border)' : 'var(--border-strong)'}`,
                          textDecoration: 'none',
                          opacity: g.pass === 'no' ? 0.55 : 1,
                          translate: 'none',
                        }}
                      >
                        <span
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: hex(bg),
                            color: hex(fg),
                            font: '700 18px/1 var(--font-sans)',
                          }}
                        >
                          Aa
                        </span>
                        <span
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 2,
                            padding: '2px 5px',
                            background: 'var(--surface)',
                            color: g.pass === 'no' ? 'var(--ink-muted)' : 'var(--ink)',
                            font: '600 10px/14px var(--font-sans)',
                          }}
                        >
                          <span>{r.toFixed(1)}</span>
                          <span>{g.pass === 'no' ? '✕' : g.label}</span>
                        </span>
                      </a>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
