import { countryName, personKey, type RunRecord } from '@/lib/usage';
import type { PluginEvent } from '@/lib/plugin-usage';

/**
 * Where the product is used, by country, for the admin map.
 *
 * Three products report a country: the website and the Chrome extension through
 * the audit log, and the Figma plugin through its anonymous events. A user is a
 * person on the first two and an install on the third, so someone who uses the
 * website and the plugin counts once in each. Our own weekly audits are not use.
 */

export const PRODUCTS = [
  { id: 'site', label: 'Website' },
  { id: 'extension', label: 'Chrome extension' },
  { id: 'plugin', label: 'Figma plugin' },
] as const;
export type ProductId = (typeof PRODUCTS)[number]['id'];

export type Place = {
  code: string;
  name: string;
  /** People on the website and extension, plus plugin installs. */
  users: number;
  audits: number;
  /** Users per product. */
  site: number;
  extension: number;
  plugin: number;
  /** Busiest first. The plugin does not record a city. */
  cities: { name: string; audits: number }[];
  lastSeen: number;
};

export type Places = { places: Place[]; users: number; audits: number; unknown: number };

export function placesFrom(runs: RunRecord[], events: PluginEvent[], product: ProductId | ''): Places {
  type Draft = { users: Record<ProductId, Set<string>>; audits: number; cities: Map<string, number>; lastSeen: number };
  const byCode = new Map<string, Draft>();
  const everyone = new Set<string>();
  const nowhere = new Set<string>();
  let audits = 0;

  const add = (from: ProductId, code: string | null, user: string | null, at: number, isAudit: boolean, city: string | null) => {
    if (product && product !== from) return;
    const who = user ? `${from}:${user}` : null;
    if (who) everyone.add(who);
    if (isAudit) audits += 1;
    if (!code || !/^[A-Z]{2}$/.test(code)) {
      if (who) nowhere.add(who);
      return;
    }
    let draft = byCode.get(code);
    if (!draft) {
      draft = { users: { site: new Set(), extension: new Set(), plugin: new Set() }, audits: 0, cities: new Map(), lastSeen: 0 };
      byCode.set(code, draft);
    }
    if (who) draft.users[from].add(who);
    if (isAudit) draft.audits += 1;
    if (city && isAudit) draft.cities.set(city, (draft.cities.get(city) ?? 0) + 1);
    draft.lastSeen = Math.max(draft.lastSeen, at);
  };

  for (const run of runs) {
    if (run.source !== 'site' && run.source !== 'extension') continue;
    add(run.source, run.country, personKey(run), run.at, true, run.city);
  }
  for (const e of events) add('plugin', e.country, e.install, e.at, e.event === 'audit', null);

  const places = [...byCode.entries()]
    .map(([code, d]): Place => ({
      code,
      name: countryName(code) ?? code,
      users: d.users.site.size + d.users.extension.size + d.users.plugin.size,
      audits: d.audits,
      site: d.users.site.size,
      extension: d.users.extension.size,
      plugin: d.users.plugin.size,
      cities: [...d.cities.entries()].map(([name, n]) => ({ name, audits: n })).sort((a, b) => b.audits - a.audits),
      lastSeen: d.lastSeen,
    }))
    .sort((a, b) => b.users - a.users || b.audits - a.audits || a.name.localeCompare(b.name));

  return { places, users: everyone.size, audits, unknown: nowhere.size };
}
