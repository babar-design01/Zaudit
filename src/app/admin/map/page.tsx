import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { one, type Asked } from '@/components/admin/filters';
import { RANGES, inRange, rangeOf, whenLabel } from '@/components/admin/format';
import { SignIn } from '@/components/admin/SignIn';
import { WorldMap } from '@/components/admin/WorldMap';
import { adminEnabled, isAdmin } from '@/lib/admin';
import { PRODUCTS, placesFrom } from '@/lib/places';
import { listPluginEvents } from '@/lib/plugin-usage';
import { listRuns } from '@/lib/usage';

export const dynamic = 'force-dynamic';

const CITIES = 3;

/** Where in the world the website, the Chrome extension and the Figma plugin are used. */
export default async function MapPage({ searchParams }: { searchParams: Promise<Asked> }) {
  if (!adminEnabled()) notFound();
  if (!(await isAdmin())) return <SignIn />;

  const asked = await searchParams;
  const range = rangeOf(one(asked.range), 'all');
  const product = PRODUCTS.find((p) => p.id === one(asked.product))?.id ?? '';
  const [runs, events] = await Promise.all([listRuns(), listPluginEvents()]);
  const { places, users, audits, unknown } = placesFrom(inRange(runs, range), inRange(events, range), product);

  return (
    <AdminShell active="map" title="Map">
      <form method="get" className="admin-filters short">
        <label>
          Product
          <select name="product" defaultValue={product}>
            <option value="">All products</option>
            {PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Period
          <select name="range" defaultValue={range}>
            {RANGES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">Apply</button>
        {(product || range !== 'all') && (
          <Link href="/admin/map" className="admin-clear">
            Clear
          </Link>
        )}
      </form>

      <div className="admin-tiles">
        <Tile label="Countries" value={places.length} />
        <Tile label="Users" value={users} note="People and plugin installs" />
        <Tile label="Audits" value={audits} />
        <Tile label="Location unknown" value={unknown} note="Users we could not place" />
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <h2>Users by country</h2>
          <small>Each pin shows how many people use it there. Point at one for the full numbers.</small>
        </div>
        <WorldMap places={places} />
      </section>

      <section className="admin-card admin-flush">
        <div className="admin-card-head">
          <h2>
            {places.length} {places.length === 1 ? 'country' : 'countries'}
          </h2>
          <small>Location comes from the network address, so a VPN can place someone in the wrong country.</small>
        </div>
        {places.length === 0 ? (
          <p className="admin-empty">No use in this period.</p>
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Country</th>
                  <th scope="col" className="num">Users</th>
                  <th scope="col" className="num">Audits</th>
                  <th scope="col" className="num">Website</th>
                  <th scope="col" className="num">Extension</th>
                  <th scope="col" className="num">Figma plugin</th>
                  <th scope="col">Last used</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {places.map((p) => (
                  <tr key={p.code}>
                    <td>
                      {p.name}
                      {p.cities.length > 0 && (
                        <small>
                          {p.cities.slice(0, CITIES).map((c) => c.name).join(', ')}
                          {p.cities.length > CITIES && ` and ${p.cities.length - CITIES} more`}
                        </small>
                      )}
                    </td>
                    <td className="num">{p.users}</td>
                    <td className="num">{p.audits}</td>
                    <td className="num">{p.site || '–'}</td>
                    <td className="num">{p.extension || '–'}</td>
                    <td className="num">{p.plugin || '–'}</td>
                    <td className="nowrap">{whenLabel(p.lastSeen)}</td>
                    <td>{p.site || p.extension ? <Link href={`/admin/audits?q=${encodeURIComponent(p.name)}`}>View</Link> : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminShell>
  );
}

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="admin-card admin-tile">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}
