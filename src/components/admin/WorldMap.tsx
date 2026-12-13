import type { Place } from '@/lib/places';
import { MapTips } from './MapTips';
import { BADGE, HEAD, placePins } from './pins';
import world from './world-map.json';

/**
 * The world, shaded by how many people use the product in each country, with a pin
 * on each one showing the number, the country and its main cities. Outlines are
 * Natural Earth's (public domain), drawn once into world-map.json. Places too small
 * for an outline at this size, like Singapore, get a dot when they have users. The
 * table under the map carries the same numbers for anyone who cannot use it.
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

/** One person, or two when a country has more than one user. Drawn around 0,0. */
const PERSON = 'M0,-0.6a2.7,2.7 0 1 0 0,-5.4a2.7,2.7 0 0 0 0,5.4ZM-5,5.2c0,-2.9 2.2,-4.8 5,-4.8s5,1.9 5,4.8Z';
const PEOPLE =
  'M-1.8,-0.6a2.5,2.5 0 1 0 0,-5a2.5,2.5 0 0 0 0,5ZM-6.6,4.9c0,-2.8 2.1,-4.5 4.8,-4.5s4.8,1.7 4.8,4.5ZM2.4,-0.8a2.2,2.2 0 1 0 0,-4.5c-0.3,0 -0.6,0.1 -0.9,0.2c0.5,0.6 0.8,1.4 0.8,2.2s-0.3,1.5 -0.8,2c0.3,0.1 0.6,0.1 0.9,0.1ZM4.2,4.9h2.6c0,-2.6 -1.7,-4.2 -4.1,-4.3c1,1 1.5,2.5 1.5,4.3Z';

const CITIES = 2;
/** The main cities, without repeating the country, as in Singapore. */
function citiesOf(p: Place): string {
  const cities = p.cities.filter((c) => c.name !== p.name);
  const more = cities.length - CITIES;
  return cities.length === 0 ? '' : cities.slice(0, CITIES).map((c) => c.name).join(', ') + (more > 0 ? ` +${more}` : '');
}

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

  const spots = new Map(([...world.centers, ...world.dots] as [string, number, number][]).map(([code, x, y]) => [code, { x, y }]));
  const pins = placePins(
    places.flatMap((p) => {
      const spot = spots.get(p.code);
      return spot && p.users > 0 ? [{ code: p.code, name: p.name, users: p.users, cities: citiesOf(p), ...spot }] : [];
    }),
    world,
  );
  const busiest = pins.reduce<(typeof pins)[number] | null>((top, p) => (!top || p.users > top.users ? p : top), null);

  return (
    <>
      <MapTips tips={tips} start={busiest ? busiest.x / world.width : 0.5}>
        <svg viewBox={`0 ${world.top} ${world.width} ${world.height}`} role="img" aria-label={`World map of where ProCurveUX is used: ${plural(places.length, 'country', 'countries')}. The table below lists each one.`} className="admin-map">
          {world.shapes.map((s, i) => {
            const place = s.id ? by.get(s.id) : undefined;
            return <path key={s.id ?? i} d={s.d} data-c={place ? s.id : undefined} data-step={place ? stepOf(place.users) : undefined} />;
          })}
          {tiny.map(([code, x, y]) => (
            <circle key={code} cx={x} cy={y} r={4.5} data-c={code} data-step={stepOf(by.get(code)!.users)} />
          ))}
          {/* Lines go under every pin, so none crosses a face. */}
          {pins.filter((p) => !p.path).map((p) => (
            <g key={p.code} className="admin-pin-line">
              <line x1={p.x} y1={p.y} x2={p.cx.toFixed(1)} y2={p.cy.toFixed(1)} />
              <circle cx={p.x} cy={p.y} r={2.2} />
            </g>
          ))}
          {pins.map((p) => (
            <g key={p.code} className="admin-pin" data-c={p.code}>
              {p.path ? <path className="admin-pin-drop" d={p.path} /> : <circle className="admin-pin-drop" cx={p.cx} cy={p.cy} r={HEAD} />}
              <path className="admin-pin-who" d={p.users > 1 ? PEOPLE : PERSON} transform={`translate(${p.cx.toFixed(1)} ${p.cy.toFixed(1)})`} />
              <rect x={p.badge.x} y={p.badge.y} width={p.badge.width} height={BADGE} rx={BADGE / 2} />
              <text className="admin-pin-count" x={p.badge.x + p.badge.width / 2} y={p.badge.y + 10.5} textAnchor="middle">
                {p.users}
              </text>
              {p.label && (
                <text className="admin-pin-name" x={p.label.x} y={p.label.y} textAnchor={p.label.anchor}>
                  {p.name}
                  {p.label.cities && (
                    <tspan x={p.label.x} dy={10.5}>
                      {p.cities}
                    </tspan>
                  )}
                </text>
              )}
            </g>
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
