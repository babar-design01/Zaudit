/**
 * Where each country's pin and name go on the admin map.
 *
 * A pin's tip always touches its own country. Its head normally sits straight
 * above, and leans when a neighbour is in the way. Where countries are packed, as
 * in Europe, the head moves further off and a thin line joins it to its country. The busiest country chooses first. A name that fits nowhere, or
 * that takes the only room left for another pin, is left off; the pin and its
 * number never are. Units are the map's own.
 */

export type Spot = { code: string; name: string; users: number; cities: string; x: number; y: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };
export type Pin = Spot & {
  /** The middle of the pin's round head. */
  cx: number;
  cy: number;
  /** The whole pin shape, tip included. Null when a line joins a round head to the country. */
  path: string | null;
  badge: { x: number; width: number; y: number };
  label: { x: number; y: number; anchor: 'start' | 'end'; cities: boolean } | null;
  /** The space the head and its number take, and the space the name takes. */
  headBox: Box;
  labelBox: Box | null;
};

export const HEAD = 11;
export const BADGE = 14;
const NAME_LINE = 12;
const CITY_LINE = 10.5;
const LEANS = [0, 25, -25, 50, -50, 75, -75, 100, -100, 130, -130, 180];
const REACHES = [20, 27, 36, 46, 58, 72, 88, 106, 125];
/** Any further than this and a drop turns into a spike. */
const LONGEST_DROP = 27;

const hit = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const holds = (b: Box, p: Spot) => p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A drop: a circle joined to its tip by the two lines that just touch it. */
function drop(tip: Spot, cx: number, cy: number): string {
  const reach = Math.hypot(tip.x - cx, tip.y - cy);
  const toTip = Math.atan2(tip.y - cy, tip.x - cx);
  const spread = Math.acos(HEAD / reach);
  const at = (angle: number) => `${r1(cx + HEAD * Math.cos(angle))},${r1(cy + HEAD * Math.sin(angle))}`;
  return `M${r1(tip.x)},${r1(tip.y)}L${at(toTip + spread)}A${HEAD},${HEAD} 0 1 1 ${at(toTip - spread)}Z`;
}

type Frame = { width: number; top: number; height: number };

/** Country names matter more than cities, so a map too full for both keeps the names. */
export function placePins(spots: Spot[], map: Frame): Pin[] {
  const named = (pins: Pin[]) => pins.filter((p) => p.label).length;
  const full = layOut(spots, map);
  if (named(full) === spots.length) return full;
  const bare = layOut(spots.map((s) => ({ ...s, cities: '' })), map);
  return named(bare) > named(full) ? bare : full;
}

function layOut(spots: Spot[], map: Frame): Pin[] {
  const pins: Pin[] = [];
  const onMap = (b: Box) => b.x0 >= 0 && b.x1 <= map.width && b.y0 >= map.top && b.y1 <= map.top + map.height;
  const offHeads = (b: Box) => !pins.some((p) => hit(p.headBox, b));
  const namesUnder = (b: Box) => pins.filter((p) => p.labelBox && hit(p.labelBox, b));
  const free = (b: Box) => onMap(b) && offHeads(b) && namesUnder(b).length === 0;

  for (const spot of [...spots].sort((a, b) => b.users - a.users)) {
    const others = spots.filter((s) => s !== spot);
    const badgeWidth = Math.max(BADGE, 8 + String(spot.users).length * 6);
    const nameWidth = spot.name.length * 6.5 + 4;
    const fullWidth = Math.max(nameWidth, spot.cities.length * 5.1 + 4);
    /** The cost of standing on a neighbour, or where its upright pin would go. */
    const covers = (b: Box) =>
      others.reduce((sum, o) => {
        const upright = { x0: o.x - HEAD, x1: o.x + HEAD + 8, y0: o.y - REACHES[0] - HEAD - 4, y1: o.y - 4 };
        return sum + (holds(b, o) ? 6 : 0) + (hit(b, upright) ? 12 : 0);
      }, 0);

    let best: { cost: number; cx: number; cy: number; head: Box; label: Pin['label']; box: Box | null } | null = null;
    const offer = (next: NonNullable<typeof best>) => {
      if (!best || next.cost < best.cost) best = next;
    };

    for (const reach of REACHES) {
      for (const lean of LEANS) {
        const turn = (lean * Math.PI) / 180;
        const cx = spot.x + reach * Math.sin(turn);
        const cy = spot.y - reach * Math.cos(turn);
        const right = Math.max(HEAD, 5 + badgeWidth) + 1;
        const head: Box = { x0: cx - HEAD - 1, y0: cy - HEAD - 6, x1: cx + right, y1: cy + HEAD + 1 };
        const strain = (reach - REACHES[0]) * 0.8 + Math.abs(lean) * 0.12 + Math.max(0, Math.abs(lean) - 50) * 0.5 + covers(head);
        if (!free(head)) {
          // Sitting on a name is a last resort, and on another pin the very last.
          const blocked = (onMap(head) ? 0 : 50_000) + (offHeads(head) ? 0 : 10_000);
          offer({ cost: 1_000 + blocked + strain + namesUnder(head).length * 100, cx, cy, head, label: null, box: null });
          continue;
        }
        offer({ cost: 60 + strain, cx, cy, head, label: null, box: null });
        for (const cities of spot.cities ? [true, false] : [false]) {
          const width = cities ? fullWidth : nameWidth;
          const tall = cities ? NAME_LINE + CITY_LINE : NAME_LINE;
          for (const side of ['start', 'end'] as const) {
            const x = side === 'start' ? head.x1 + 2 : head.x0 - 2;
            const y0 = cy - tall / 2 + 1;
            const box: Box = { x0: side === 'start' ? x : x - width, x1: side === 'start' ? x + width : x, y0, y1: y0 + tall };
            if (!free(box)) continue;
            offer({ cost: strain + covers(box) + (cities || !spot.cities ? 0 : 14) + (side === 'end' ? 3 : 0), cx, cy, head, label: { x, y: y0 + 9.5, anchor: side, cities }, box });
          }
        }
      }
    }

    const { cx, cy, head, label, box } = best!;
    for (const p of namesUnder(head)) {
      p.label = null;
      p.labelBox = null;
    }
    pins.push({ ...spot, cx, cy, path: Math.hypot(cx - spot.x, cy - spot.y) > LONGEST_DROP + 0.5 ? null : drop(spot, cx, cy), badge: { x: cx + 5, y: cy - HEAD - 5, width: badgeWidth }, label, headBox: head, labelBox: box });
  }
  // Lower pins are drawn last, so they stand in front as they would on a wall.
  return pins.sort((a, b) => a.y - b.y);
}
