import type { CSSProperties } from 'react';
import type { Cover, CoverArt, CoverBars } from '@/content/blog';

/**
 * An article's cover. The articles in the code each have a picture of their own.
 * One written in the admin has a drawing instead: its sections or its headline
 * figure on a card, over the brand's glow field.
 *
 * Decorative: the article's title says what it is about, so the cover is
 * hidden from assistive tech.
 */

/** Where the four glows sit; each cover takes a different arrangement. */
const LAYOUTS: Record<Cover, [string, string, string, string]> = {
  coverage: ['left:-12%;top:-30%', 'right:-14%;top:-10%', 'right:10%;bottom:-40%', 'left:18%;bottom:-36%'],
  browser: ['right:-10%;top:-34%', 'left:-16%;top:-6%', 'left:12%;bottom:-42%', 'right:16%;bottom:-34%'],
  conversion: ['left:20%;top:-40%', 'left:-18%;bottom:-30%', 'right:-12%;top:-8%', 'right:22%;bottom:-38%'],
  lawsuits: ['right:18%;top:-38%', 'right:-16%;bottom:-24%', 'left:-10%;top:-20%', 'left:14%;bottom:-40%'],
  wcag22: ['left:-8%;top:-36%', 'right:-18%;top:4%', 'left:22%;bottom:-44%', 'right:8%;bottom:-30%'],
  contrast: ['right:6%;top:-42%', 'left:-20%;top:10%', 'right:-14%;bottom:-28%', 'left:26%;bottom:-40%'],
  targets: ['left:30%;top:-44%', 'right:-20%;top:-12%', 'left:-14%;bottom:-26%', 'right:20%;bottom:-42%'],
  layoutshift: ['right:-6%;top:-40%', 'left:-14%;top:-24%', 'right:24%;bottom:-44%', 'left:4%;bottom:-30%'],
  heuristics: ['left:-16%;top:-14%', 'right:14%;top:-44%', 'right:-12%;bottom:-32%', 'left:20%;bottom:-38%'],
  zeeframes: ['right:-14%;top:-26%', 'left:12%;top:-42%', 'left:-18%;bottom:-24%', 'right:18%;bottom:-40%'],
  scoring: ['left:-10%;top:-38%', 'right:-16%;top:-4%', 'left:24%;bottom:-42%', 'right:10%;bottom:-32%'],
  goals: ['right:12%;top:-40%', 'left:-18%;top:-8%', 'right:-12%;bottom:-30%', 'left:16%;bottom:-40%'],
  manual: ['left:26%;top:-42%', 'right:-18%;top:-16%', 'left:-12%;bottom:-28%', 'right:22%;bottom:-40%'],
  fullpage: ['right:-8%;top:-36%', 'left:-16%;top:-18%', 'right:26%;bottom:-42%', 'left:6%;bottom:-32%'],
  keyboard: ['left:-14%;top:-20%', 'right:16%;top:-42%', 'right:-10%;bottom:-30%', 'left:22%;bottom:-36%'],
  bounce: ['right:20%;top:-40%', 'left:-16%;top:-12%', 'right:-14%;bottom:-26%', 'left:10%;bottom:-40%'],
};

const toStyle = (s: string): CSSProperties =>
  Object.fromEntries(s.split(';').map((kv) => kv.split(':') as [string, string]));

const card: CSSProperties = {
  background: '#FFFFFF',
  borderRadius: '8px',
  boxShadow: '0 0 0 6px rgba(255, 255, 255, 0.5), 0 12px 28px rgba(20, 40, 90, 0.1)',
};
const tiny: CSSProperties = { font: '600 10px/14px var(--font-sans)', letterSpacing: '0.04em', textTransform: 'uppercase' };

/** The article's first sections, numbered: the cover of an article with no headline figure. */
function Sections({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div style={{ ...card, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px', width: '232px', boxSizing: 'border-box' }}>
      <span style={{ ...tiny, color: '#3A3D44', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
      {lines.map((line, i) => (
        <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', font: '500 11px/16px var(--font-sans)', color: '#3A3D44' }}>
          <span style={{ ...tiny, flexShrink: 0, width: '18px', height: '18px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: '4px', background: i ? '#E8F0FE' : 'var(--blue)', color: i ? 'var(--accent-fg)' : '#FFFFFF' }}>{i + 1}</span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{line}</span>
        </span>
      ))}
    </div>
  );
}

/** A few labelled bars, longest set in brand blue: the figure an article turns on. */
function Bars(bars: CoverBars) {
  return (
    <div style={{ ...card, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px', width: '232px' }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <span style={{ ...tiny, color: '#3A3D44' }}>{bars.title}</span>
        <span style={{ ...tiny, color: 'var(--accent-fg)', background: '#E8F0FE', padding: '2px 6px', borderRadius: '2px', whiteSpace: 'nowrap' }}>{bars.chip}</span>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {bars.rows.map((r, i) => (
          <span key={i} style={{ display: 'grid', gridTemplateColumns: '64px 1fr 38px', alignItems: 'center', gap: '8px', font: '500 10px/14px var(--font-sans)', color: '#3A3D44' }}>
            {r.label}
            <span style={{ height: '8px', borderRadius: '3px', background: '#EEF1F7' }}>
              <span style={{ display: 'block', height: '100%', width: `${r.share}%`, borderRadius: '3px', background: r.strong ? 'var(--blue)' : '#A9B3FF' }} />
            </span>
            <span style={{ textAlign: 'right', fontWeight: 600, color: '#16181D' }}>{r.value}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

/** `eager` is for a cover at the top of its page; the others load as they come near. */
export function BlogCover({ cover, art, eager, style }: { cover: Cover; art?: CoverArt; eager?: boolean; style?: CSSProperties }) {
  if (!art) {
    return (
      <div aria-hidden="true" data-blog-cover style={{ position: 'relative', overflow: 'hidden', background: 'var(--bg-mist)', ...style }}>
        <img src={`/blog/covers/${cover}.webp`} alt="" width={1586} height={992} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      </div>
    );
  }
  const [a, b, c, d] = LAYOUTS[cover].map(toStyle);
  const blob: CSSProperties = { position: 'absolute', width: '75%', height: '110%', borderRadius: '50%', pointerEvents: 'none' };
  return (
    <div
      aria-hidden="true"
      data-blog-cover
      style={{ position: 'relative', overflow: 'hidden', background: 'var(--bg-mist)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }}
    >
      <span style={{ ...blob, ...a, background: 'var(--glow-cyan)', filter: 'blur(60px)', opacity: 0.8 }} />
      <span style={{ ...blob, ...b, background: 'var(--glow-blue)', filter: 'blur(70px)', opacity: 0.6 }} />
      <span style={{ ...blob, ...c, background: 'var(--glow-periwinkle)', filter: 'blur(60px)', opacity: 0.65 }} />
      <span style={{ ...blob, ...d, background: 'var(--glow-white)', filter: 'blur(50px)', opacity: 0.85 }} />
      <div data-blog-motif style={{ position: 'relative' }}>
        {'lines' in art ? <Sections {...art} /> : <Bars {...art} />}
      </div>
    </div>
  );
}
