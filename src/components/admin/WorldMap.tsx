import type { Place } from '@/lib/places';
import { MapTips } from './MapTips';
import world from './world-map.json';

/**
 * The world, shaded by how many people use the product in each country. Outlines
 * are Natural Earth's (public domain), drawn once into world-map.json. Places too
 * small for an outline at this size, like Singapore, get a dot when they have users.
 * The table under the map carries the same numbers for anyone who cannot use it.
 */

/** Fixed steps, so a colour means the same thing from one month to the next. */
const STEPS = [
  { from: 1, label: '1' },
  { from: 2, label: '2–5' },
  { from: 6, label: '6–20' },
  { from: 21, label: '21–100' },
  { from: 101, label: 'Over 100' },
];
const stepOf = (users: number) => STEPS.reduce((at, s, i) => (users >= s.from ? i + 1 : at), 1);

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function WorldMap({ places }: { places: Place[] }) {
  const by = new Map(places.map((p) => [p.code, p]));
  const tips = Object.fromEntries(
    places.map((p) => [
      p.code,
      {
        name: p.name,
        lines: [
          `${plural(p.users, 'user')}, ${plural(p.audits, 'audit')}`,
          [p.site && `Website ${p.site}`, p.extension && `Extension ${p.extension}`, p.plugin && `Figma plugin ${p.plugin}`].filter(Boolean).join(' · '),
        ].filter(Boolean),
      },
    ]),
  );
  const tiny = (world.dots as [string, number, number][]).filter(([code]) => by.has(code));

  return (
    <>
      <MapTips tips={tips}>
        <svg viewBox={`0 ${world.top} ${world.width} ${world.height}`} role="img" aria-label={`World map of where ProCurveUX is used: ${plural(places.length, 'country', 'countries')}. The table below lists each one.`} className="admin-map">
          {world.shapes.map((s, i) => {
            const place = s.id ? by.get(s.id) : undefined;
            return <path key={s.id ?? i} d={s.d} data-c={place ? s.id : undefined} data-step={place ? stepOf(place.users) : undefined} />;
          })}
          {tiny.map(([code, x, y]) => (
            <circle key={code} cx={x} cy={y} r={4.5} data-c={code} data-step={stepOf(by.get(code)!.users)} />
          ))}
        </svg>
      </MapTips>
      <ul className="admin-legend" aria-label="Users per country">
        <li>
          <i /> None
        </li>
        {STEPS.map((s, i) => (
          <li key={s.label}>
            <i data-step={i + 1} /> {s.label}
          </li>
        ))}
      </ul>
    </>
  );
}
