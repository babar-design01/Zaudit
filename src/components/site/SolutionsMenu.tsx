'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { color, radius, t } from '@/design/tokens';

/*
 * The free supporting tools, guides and comparisons around the audit. The
 * audit itself is not listed here: it has the button beside the menu. Only
 * pages that are live go in.
 * scripts/site-checks.ts checks each href has a page.
 */
type Item = { label: string; href: string; note: string; icon: keyof typeof ICONS };

export const SOLUTION_GROUPS: { heading: string; items: Item[] }[] = [
  {
    heading: 'Free tools',
    items: [
      { label: 'Color contrast checker', href: '/color-contrast-checker', note: 'Test text and background colours against WCAG', icon: 'contrast' },
      { label: 'Image color picker', href: '/image-color-picker', note: 'Pull a colour palette from any photo', icon: 'image' },
    ],
  },
  {
    heading: 'Free guides',
    items: [
      { label: 'Accessibility checklist', href: '/accessibility-checklist', note: 'WCAG 2.2 AA in plain words', icon: 'access' },
      { label: 'UX laws explained', href: '/ux-laws', note: '10 principles behind usable sites', icon: 'laws' },
      { label: 'UX audit template', href: '/ux-audit-template', note: 'A printable checklist for one page', icon: 'template' },
    ],
  },
  {
    heading: 'Compare',
    items: [
      { label: 'ProCurveUX vs Lighthouse', href: '/compare/lighthouse', note: 'Speed scores vs a UX audit', icon: 'compare' },
      { label: 'ProCurveUX vs Clarity', href: '/compare/clarity', note: 'Recordings vs a UX audit', icon: 'compare' },
    ],
  },
];

const AGENCIES = { label: 'For agencies', href: '/for-agencies', note: 'Audit a prospect’s site before the first call' };

const ICONS = {
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" />
      <circle cx="9" cy="9.5" r="1.6" />
      <path d="m4 17 4.5-4.5 3.5 3.5 3-3 5 5" />
    </>
  ),
  contrast: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor" stroke="none" />
    </>
  ),
  template: (
    <>
      <rect x="4.5" y="4" width="15" height="17" rx="1.5" />
      <path d="m8 9 1.5 1.5L12 8M8 15l1.5 1.5L12 14M14.5 9.5H17M14.5 15.5H17" />
    </>
  ),
  access: (
    <>
      <circle cx="12" cy="4.8" r="1.6" />
      <path d="M5 8.5c2.3.7 4.6 1 7 1s4.7-.3 7-1M12 9.5V14m0 0-3 6.5M12 14l3 6.5" />
    </>
  ),
  laws: (
    <>
      <path d="M12 3.5v17M7 20.5h10M5 7.5h14" />
      <path d="m5 7.5-2.5 6a2.8 2.8 0 0 0 5 0zM19 7.5l-2.5 6a2.8 2.8 0 0 0 5 0z" />
    </>
  ),
  compare: (
    <>
      <path d="M4 8h13m0 0-3.5-3.5M17 8l-3.5 3.5M20 16H7m0 0 3.5-3.5M7 16l3.5 3.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <span
      aria-hidden="true"
      style={{
        flex: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 36,
        height: 36,
        borderRadius: radius.lg,
        background: color.blueTint,
        color: color.blue,
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {ICONS[name]}
      </svg>
    </span>
  );
}

/**
 * "Tools" in the nav: a button that opens a wide panel of every free tool,
 * guide and comparison. On a wide screen it opens on hover or click and closes
 * on Escape, a click outside, or focus leaving it. Inside the phone menu the
 * same panel opens in place, one column.
 */
export function SolutionsMenu() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const here = SOLUTION_GROUPS.some((g) => g.items.some((i) => i.href === pathname)) || pathname === AGENCIES.href;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // Hover opens it only where there is a mouse and the full nav is showing.
  const hoverable = () => window.matchMedia('(hover: hover) and (min-width: 901px)').matches;
  // The pointer reaches the button just before it clicks it. A click that soon
  // after hover opened the panel keeps it open instead of toggling it shut.
  const hoverOpenedAt = useRef(0);
  const enter = () => {
    if (!hoverable()) return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (!open) hoverOpenedAt.current = Date.now();
    setOpen(true);
  };
  const toggle = () => {
    if (Date.now() - hoverOpenedAt.current < 400) return;
    setOpen((o) => !o);
  };
  const leave = () => {
    if (!hoverable()) return;
    closeTimer.current = setTimeout(() => setOpen(false), 160);
  };

  return (
    <div
      ref={wrap}
      data-solutions
      onMouseEnter={enter}
      onMouseLeave={leave}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      // The phone menu closes when anything inside it is clicked; opening this must not.
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) e.stopPropagation();
      }}
    >
      <button
        ref={button}
        type="button"
        className="ax-navlink"
        data-solutions-trigger
        aria-expanded={open}
        aria-controls="nav-solutions"
        onClick={toggle}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          font: t(500, 14, 20),
          color: open || here ? color.ink : color.inkMuted,
          // The current section is underlined as well as darker, as the other links are (WCAG 1.4.1).
          textDecoration: here ? 'underline' : 'none',
          textDecorationThickness: 2,
          textUnderlineOffset: 6,
          padding: '7px 12px',
          border: 'none',
          borderRadius: radius.lg,
          background: 'transparent',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        Tools
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{ transition: 'transform 0.2s ease', transform: open ? 'rotate(180deg)' : 'none' }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div id="nav-solutions" data-solutions-panel data-open={open ? '' : undefined} hidden={!open}>
        <div data-solutions-grid>
          {SOLUTION_GROUPS.map((g) => (
            <div key={g.heading} style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              <p
                style={{
                  margin: '0 0 6px',
                  padding: '0 10px',
                  font: t(600, 12, 16),
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: color.inkMuted,
                }}
              >
                {g.heading}
              </p>
              {g.items.map((i) => (
                <a
                  key={i.href}
                  href={i.href}
                  data-solutions-item
                  aria-current={i.href === pathname ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <Icon name={i.icon} />
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                    <span style={{ font: t(600, 14, 20), color: color.ink }}>{i.label}</span>
                    <span style={{ font: t(400, 13, 18), color: color.inkSecondary }}>{i.note}</span>
                  </span>
                </a>
              ))}
            </div>
          ))}
        </div>

        <a href={AGENCIES.href} data-solutions-foot onClick={() => setOpen(false)}>
          <span style={{ font: t(600, 14, 20), color: color.ink }}>{AGENCIES.label}</span>
          <span style={{ font: t(400, 13, 18), color: color.inkSecondary }}>{AGENCIES.note}</span>
          <span aria-hidden="true" style={{ marginLeft: 'auto', color: color.blue, font: t(600, 14, 20) }}>
            →
          </span>
        </a>
      </div>
    </div>
  );
}
