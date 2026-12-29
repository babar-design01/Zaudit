import { countryName, peopleFrom, personKey, type Person, type RunRecord, type RunStatus } from '@/lib/usage';
import { inRange, rangeOf, type RangeId } from './format';

export const STATUSES: { id: RunStatus; label: string }[] = [
  { id: 'scored', label: 'Scored' },
  { id: 'unscored', label: 'No score' },
  { id: 'failed', label: 'Failed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const SOURCES: { id: NonNullable<RunRecord['source']>; label: string }[] = [
  { id: 'site', label: 'Website' },
  { id: 'extension', label: 'Extension' },
  { id: 'weekly', label: 'Weekly audits' },
];

export type Filters = {
  q: string;
  status: RunStatus | '';
  source: NonNullable<RunRecord['source']> | '';
  range: RangeId;
  /** Two-letter country codes, any of which matches. `none` stands for audits with no country. Empty means every country. */
  countries: string[];
  /** One person's audits, from a Visitors row. */
  person: string;
  /** Whether anything differs from what the page opens with. */
  active: boolean;
};

export type Asked = Record<string, string | string[] | undefined>;

/** A repeated parameter arrives as a list. Only the country filter offers one; everywhere else it is ignored. */
export const one = (value: string | string[] | undefined) => (typeof value === 'string' ? value : '');

/** Stands in for audits whose country was not known, so they can be picked too. */
export const NO_COUNTRY = 'none';

/** Every value of a parameter that may repeat. */
const many = (value: string | string[] | undefined) => (Array.isArray(value) ? value : value ? [value] : []);

function readCountries(value: string | string[] | undefined): string[] {
  const codes = many(value)
    .map((code) => code.trim())
    .map((code) => (code === NO_COUNTRY ? code : code.toUpperCase()))
    .filter((code) => code === NO_COUNTRY || /^[A-Z]{2}$/.test(code));
  return [...new Set(codes)].slice(0, 60);
}

export function readFilters(asked: Asked, fallback: RangeId = 'all'): Filters {
  const q = one(asked.q).trim();
  const status = STATUSES.find((s) => s.id === one(asked.status))?.id ?? '';
  const source = SOURCES.find((s) => s.id === one(asked.source))?.id ?? '';
  const range = rangeOf(one(asked.range), fallback);
  const person = one(asked.person);
  const countries = readCountries(asked.country);
  return { q, status, source, range, countries, person, active: !!(q || status || source || person || countries.length) || range !== fallback };
}

/** The filters as a query string, so a link or a download shows what the page is showing. */
export function filterQuery(filters: Filters, extra: Record<string, string> = {}): string {
  const { q, status, source, range, person, countries } = filters;
  const query = new URLSearchParams(Object.entries({ q, status, source, range: range === 'all' ? '' : range, person, ...extra }).filter(([, value]) => value));
  // Repeated, the way the form's checkboxes send them.
  for (const code of countries) query.append('country', code);
  const text = query.toString();
  return text ? `?${text}` : '';
}

function found(run: RunRecord, q: string): boolean {
  return [run.email, run.url, run.visitor, run.city, countryName(run.country), run.goal].some((field) => field?.toLowerCase().includes(q));
}

/** Everything but the period, for the chart, which always shows its own 30 days. */
export function matching(runs: RunRecord[], filters: Filters): RunRecord[] {
  const q = filters.q.toLowerCase();
  return runs.filter(
    (run) =>
      (!q || found(run, q)) &&
      (!filters.person || personKey(run) === filters.person) &&
      (!filters.countries.length || filters.countries.includes(run.country || NO_COUNTRY)) &&
      (!filters.status || run.status === filters.status) &&
      (!filters.source || run.source === filters.source),
  );
}

export const filterRuns = (runs: RunRecord[], filters: Filters) => inRange(matching(runs, filters), filters.range);

/**
 * Everyone with at least one matching audit. Their counts cover only those audits,
 * but first and last seen stay true to all of them: someone who first came a year
 * ago is not new because the period is this week.
 */
export function filterPeople(runs: RunRecord[], filters: Filters): Person[] {
  const everyone = new Map(peopleFrom(runs).map((person) => [person.key, person]));
  return peopleFrom(filterRuns(runs, filters))
    .map((person) => {
      const whole = everyone.get(person.key);
      return whole ? { ...person, firstSeen: whole.firstSeen, lastSeen: whole.lastSeen } : person;
    })
    .sort((a, b) => b.lastSeen - a.lastSeen);
}

export type CountryOption = { code: string; name: string; people: number };

/**
 * Every country anyone has audited from, with how many people, for the country
 * picker. Counted over all audits rather than the filtered ones, so the list does
 * not change under the reader as they pick.
 */
export function countryOptions(runs: RunRecord[]): CountryOption[] {
  const people = new Map<string, Set<string>>();
  for (const run of runs) {
    const code = run.country || NO_COUNTRY;
    if (!people.has(code)) people.set(code, new Set());
    people.get(code)!.add(personKey(run) ?? run.id);
  }
  return [...people.entries()]
    .map(([code, who]) => ({ code, name: code === NO_COUNTRY ? 'Unknown' : countryName(code) ?? code, people: who.size }))
    .sort((a, b) => (a.code === NO_COUNTRY ? 1 : b.code === NO_COUNTRY ? -1 : a.name.localeCompare(b.name)));
}
