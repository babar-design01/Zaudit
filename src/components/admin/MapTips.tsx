'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';

type Tip = { name: string; lines: string[] };

/**
 * Gives the full numbers for the country under the pointer, or the one last tapped.
 * On a narrow screen the map slides sideways, and opens on `start` (0 left, 1 right).
 * The map itself is drawn on the server.
 */
export function MapTips({ tips, start, children }: { tips: Record<string, Tip>; start: number; children: ReactNode }) {
  const slide = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = slide.current;
    if (el) el.scrollLeft = start * el.scrollWidth - el.clientWidth / 2;
  }, [start]);
  const [at, setAt] = useState<{ code: string; x: number; y: number; flip: boolean } | null>(null);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const code = (event.target as Element).closest('[data-c]')?.getAttribute('data-c');
    if (!code) return setAt(null);
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    setAt({ code, x, y: event.clientY - box.top, flip: x > box.width / 2 });
  };

  const tip = at && tips[at.code];
  return (
    <div className="admin-map-slide" ref={slide} tabIndex={0} role="group" aria-label="Map">
      <div className="admin-map-frame" onPointerMove={move} onPointerDown={move} onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}>
        {children}
        {at && tip && (
          <div className="admin-map-tip" style={{ top: at.y, left: at.x, transform: `translate(${at.flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}>
            <b>{tip.name}</b>
            {tip.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
