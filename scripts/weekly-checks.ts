/**
 * Checks for the weekly audits' schedule, its email and the admin map's counts.
 * `npm run test:weekly`. Dates are fixed, and nothing is fetched or sent.
 */
import type { AuditResult } from '../src/lib/audit/types';
import { placesFrom } from '../src/lib/places';
import { placePins, type Box } from '../src/components/admin/pins';
import world from '../src/components/admin/world-map.json';
import type { PluginEvent } from '../src/lib/plugin-usage';
import type { RunRecord } from '../src/lib/usage';
import { changes, movement, weeklyMail } from '../src/lib/weekly/email';
import { isDue, latestSlot, nextDate } from '../src/lib/weekly/schedule';
import { stopToken, type WeeklyRun, type WeeklySite } from '../src/lib/weekly/store';

let failed = 0;
const check = (name: string, ok: boolean, saw?: unknown) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok   ' : 'FAIL '} ${name}${ok || saw === undefined ? '' : ` — ${JSON.stringify(saw)}`}`);
};

/** 04:00 UTC, when the job runs: 9 in the morning in Karachi. */
const job = (date: string) => Date.parse(`${date}T04:00:00Z`);
// 14 December 2026 is a Monday.
const site = (over: Partial<WeeklySite> = {}): WeeklySite => ({ id: 'a1b2c3d4e5', url: 'https://example.com/', name: '', emails: ['a@b.co'], goal: 'health', day: 1, paused: false, since: '2026-12-09', createdAt: 0, ...over });
const ran = (date: string, over: Partial<WeeklyRun> = {}): WeeklyRun => ({ site: 'a1b2c3d4e5', at: job(date), auto: true, ok: true, report: 'x', score: 70, band: 'Good', issues: 1, critical: 0, sent: 1, note: null, ...over });

console.log('schedule');
check('the latest Monday, on a Monday, is today', latestSlot(1, job('2026-12-14')) === '2026-12-14');
check('the latest Monday, on a Sunday, is six days back', latestSlot(1, job('2026-12-20')) === '2026-12-14');
check('late evening UTC is already the next day in Karachi', latestSlot(1, Date.parse('2026-12-13T20:00:00Z')) === '2026-12-14');
check('not due before its first day', !isDue(site(), [], job('2026-12-13')));
check('due on its day', isDue(site(), [], job('2026-12-14')));
check('not due again once it ran', !isDue(site(), [ran('2026-12-14')], job('2026-12-15')));
check('due again a week later', isDue(site(), [ran('2026-12-14')], job('2026-12-21')));
check('a missed day is caught up the next day', isDue(site(), [], job('2026-12-15')));
check('a late run does not move the day', isDue(site(), [ran('2026-12-16')], job('2026-12-21')));
check('added on its own weekday, it starts the week after', !isDue(site({ since: '2026-12-14' }), [], job('2026-12-15')) && nextDate(site({ since: '2026-12-14' }), [], job('2026-12-15')) === '2026-12-21');
check('"Audit now" does not stand in for the weekly email', isDue(site(), [ran('2026-12-14', { auto: false })], job('2026-12-14')));
check('never twice on one day, even after a failure', !isDue(site(), [ran('2026-12-14', { ok: false })], job('2026-12-14') + 60_000));
check('a failure is tried again the next day', isDue(site(), [ran('2026-12-14', { ok: false })], job('2026-12-15')));
const three = ['2026-12-14', '2026-12-15', '2026-12-16'].map((d) => ran(d, { ok: false }));
check('three failures, then it waits for next week', !isDue(site(), three, job('2026-12-17')) && nextDate(site(), three, job('2026-12-17')) === '2026-12-21');
check('paused is never due', !isDue(site({ paused: true }), [], job('2026-12-14')) && nextDate(site({ paused: true }), [], job('2026-12-14')) === null);
check('next date: before its day', nextDate(site(), [], job('2026-12-11')) === '2026-12-14', nextDate(site(), [], job('2026-12-11')));
check('next date: after it ran', nextDate(site(), [ran('2026-12-14')], job('2026-12-14') + 3_600_000) === '2026-12-21');
check('next date: the morning it is due', nextDate(site(), [], Date.parse('2026-12-14T02:00:00Z')) === '2026-12-14');
check('next date: failed today, again tomorrow', nextDate(site(), [ran('2026-12-14', { ok: false })], job('2026-12-14') + 7_200_000) === '2026-12-15');

console.log('email');
const finding = (ruleId: string, checkName: string, nielsen = 2, times = 1) => ({ ruleId, checkName, source: 'measured', nielsen, evidence: Array(times).fill({}) });
const result = (overall: number, findings: ReturnType<typeof finding>[]) =>
  ({ id: 'r1', url: 'https://example.com/', overall, band: 'Good', counts: { 4: 1 }, findings }) as unknown as AuditResult;
const now = result(71, [finding('A', 'Kept', 2, 9), finding('A', 'Kept'), finding('B', 'A <script> problem', 4)]);
const before = result(76, [finding('A', 'Kept'), finding('C', 'Gone')]);
check('says what is new and what was fixed', JSON.stringify(changes(now, before)) === JSON.stringify({ fresh: ['A <script> problem'], fixed: ['Gone'] }), changes(now, before));
check('the first audit compares with nothing', changes(now, null).fresh.length === 0);
check('movement reads as words', movement(71, 76) === 'down 5 from 76' && movement(80, 76) === 'up 4 from 76' && movement(76, 76) === 'same as last time' && movement(76, null) === '');
const mail = weeklyMail({ site: site({ name: 'Shop <b>\r\nBcc: x' }), to: 'a@b.co', result: now, before, reportUrl: 'https://p.co/report/r1', stopUrl: 'https://p.co/stop?m=1&t=2', stopPost: 'https://p.co/api' });
check('text from a page or a person is escaped', !mail.html.includes('<script>') && !mail.html.includes('Shop <b>') && mail.html.includes('&lt;script&gt;'));
check('the subject is one line', !/[\r\n]/.test(mail.subject) && mail.subject.endsWith('71/100 this week (down 5)'), mail.subject);
check('a critical issue leads, however often a minor one repeats, and each is listed once', mail.text.includes('1. A <script> problem (Critical)\n2. Kept (Minor)\n\n'), mail.text);
check('two findings of one check count as one issue', mail.text.includes('2 issues found, 1 critical.'), mail.text);
check('every mail can be stopped', mail.text.includes('https://p.co/stop?m=1&t=2') && mail.headers?.['List-Unsubscribe'] === '<https://p.co/api>');
check('a stop link is per person and per site, and holds no address', stopToken('s1', 'a@b.co') !== stopToken('s1', 'c@d.co') && stopToken('s1', 'a@b.co') !== stopToken('s2', 'a@b.co') && /^[a-f0-9]{32}$/.test(stopToken('s1', 'a@b.co')));

console.log('map');
const run = (over: Partial<RunRecord>) => ({ source: 'site', country: 'PK', city: 'Lahore', email: 'a@b.co', visitor: 'v', at: 1, ...over }) as RunRecord;
const event = (over: Partial<PluginEvent>) => ({ id: 'e', at: 2, install: 'i1', event: 'open', version: null, country: 'PK', ...over }) as PluginEvent;
const runs = [run({}), run({ at: 5 }), run({ email: 'c@d.co', source: 'extension', city: 'Karachi' }), run({ country: null, email: 'n@o.co' }), run({ source: 'weekly', country: 'US', email: null })];
const events = [event({}), event({ event: 'audit' }), event({ install: 'i2', country: 'SG' })];
const all = placesFrom(runs, events, '');
const pk = all.places[0];
check('people and installs are counted once each', pk.code === 'PK' && pk.users === 3 && pk.site === 1 && pk.extension === 1 && pk.plugin === 1, pk);
check('audits, cities and last use', pk.audits === 4 && pk.cities[0].name === 'Lahore' && pk.lastSeen === 5, pk);
check('our own weekly audits are not use', !all.places.some((p) => p.code === 'US'));
check('someone we cannot place is counted apart', all.unknown === 1 && all.users === 5, all);
check('one product at a time', placesFrom(runs, events, 'plugin').places.map((p) => p.code).sort().join() === 'PK,SG' && placesFrom(runs, events, 'site').users === 2);

const middle = new Map(([...world.centers, ...world.dots] as [string, number, number][]).map(([c, x, y]) => [c, { x, y }]));
const spotsOf = (codes: string) => codes.split(' ').map((code, i) => ({ code, name: code === 'AE' ? 'United Arab Emirates' : `Country ${code}`, users: 60 - i, cities: i % 3 ? 'First City, Second +2' : '', ...middle.get(code)! }));
const lap = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const crowd = placePins(spotsOf('US PK GB IN AE DE FR ES IT NL BE PL SE NO UA TR SA EG NG KE ZA BR AR MX CA CN JP KR ID AU NZ SG PH VN PT IE CH AT'), world);
check('every country on the map has a place for its pin', world.shapes.every((s) => !s.id || middle.has(s.id)));
check('38 countries: every pin is there and none covers another', crowd.length === 38 && crowd.every((a, i) => crowd.every((b, j) => i === j || !lap(a.headBox, b.headBox))));
check('no name covers a pin or another name', crowd.every((a) => !a.labelBox || crowd.every((b) => a === b || (!lap(a.labelBox!, b.headBox) && !(b.labelBox && lap(a.labelBox!, b.labelBox))))));
check('most names fit, and the busiest always does', crowd.filter((p) => p.label).length >= 30 && !!crowd.find((p) => p.code === 'US')!.label, crowd.filter((p) => !p.label).map((p) => p.code));

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
