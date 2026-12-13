import type { WeeklyRun, WeeklySite } from './store';

/**
 * When a site's weekly audit is owed. Days are read in the team's own zone, as
 * on the rest of the admin. Nothing here reads the clock or storage, so it can
 * be tested with any date.
 *
 * A site is owed one audit for the latest of its chosen weekday, if that day
 * came after it was added, rescheduled or resumed. If the audit fails, or the
 * job did not run that day, the next day's job picks it up, up to three tries.
 */

export const ZONE = process.env.ADMIN_TIME_ZONE || 'Asia/Karachi';
const DAY = 86_400_000;
export const MAX_TRIES = 3;
/** When vercel.json runs the job, UTC. Only used to say when the next audit is. */
export const JOB_HOUR_UTC = 4;

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export const dayKey = (at: number) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
/** A date is the same weekday everywhere, so the key is read as UTC. */
const weekdayOf = (key: string) => new Date(`${key}T00:00:00Z`).getUTCDay();
const shift = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The latest date, today included, that falls on this weekday. */
export function latestSlot(day: number, now: number): string {
  const today = dayKey(now);
  return shift(today, -((weekdayOf(today) - day + 7) % 7));
}

const scheduled = (runs: WeeklyRun[], slot: string) => runs.filter((r) => r.auto && dayKey(r.at) >= slot);

export function isDue(site: WeeklySite, runs: WeeklyRun[], now: number): boolean {
  if (site.paused) return false;
  const slot = latestSlot(site.day, now);
  if (slot <= site.since) return false;
  const tries = scheduled(runs, slot);
  return !tries.some((r) => r.ok) && tries.length < MAX_TRIES && !tries.some((r) => dayKey(r.at) === dayKey(now));
}

/** The date of the next scheduled audit, or null while paused. */
export function nextDate(site: WeeklySite, runs: WeeklyRun[], now: number): string | null {
  if (site.paused) return null;
  const today = dayKey(now);
  const jobDone = new Date(now).getUTCHours() >= JOB_HOUR_UTC + 1;
  if (isDue(site, runs, now)) return jobDone ? shift(today, 1) : today;
  // Already tried today without luck, and there is a try left.
  const slot = latestSlot(site.day, now);
  const tries = scheduled(runs, slot);
  if (slot > site.since && !tries.some((r) => r.ok) && tries.length && tries.length < MAX_TRIES) return shift(today, 1);
  return shift(slot, 7);
}
