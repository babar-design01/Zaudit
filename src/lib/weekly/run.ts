import { timingSafeEqual, createHash } from 'node:crypto';
import { audit } from '@/lib/audit/engine';
import { mergeByRule } from '@/lib/audit/issues';
import { combineGoals } from '@/lib/audit/framework';
import { sendMail } from '@/lib/mail';
import { SITE } from '@/lib/page-meta';
import { getReport, putReport } from '@/lib/report/store';
import { newRunId } from '@/lib/runs';
import { NOBODY, recordRun, runFromResult, runThatStopped } from '@/lib/usage';
import { weeklyMail } from './email';
import { addRun, listWeeklyRuns, stopToken, type WeeklyRun, type WeeklySite } from './store';

const OURS = { ...NOBODY, source: 'weekly' as const };

/** Where links in an email, and the job's calls to itself, point. */
export function baseUrl(request: Request): string {
  return process.env.VERCEL_ENV === 'production' ? SITE : new URL(request.url).origin;
}

/**
 * Whether a call comes from the schedule. Vercel sends `CRON_SECRET` with every
 * scheduled call once it is set, and without it there is no telling the schedule
 * from a stranger, so the job stays closed.
 */
export function fromSchedule(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const hash = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(`Bearer ${secret}`));
}

/** Audits one site, emails the result when asked to, and writes down how it went. */
export async function runWeekly(site: WeeklySite, { auto, email, base }: { auto: boolean; email: boolean; base: string }): Promise<WeeklyRun> {
  const startedAt = Date.now();
  const goal = combineGoals([site.goal]);
  const id = newRunId(site.url, goal.id);
  const earlier = (await listWeeklyRuns(site.id)).get(site.id) ?? [];
  const run: WeeklyRun = { site: site.id, at: startedAt, auto, ok: false, report: null, score: null, band: null, issues: 0, critical: 0, sent: 0, note: null };

  try {
    const result = await audit(site.url, { goals: goal.ids, id });
    await putReport(result);
    await recordRun(runFromResult(result, OURS, false));
    run.report = result.id;

    if (result.overall == null) {
      // Nothing worth an email: too little of the page could be measured.
      run.note = 'Too little of the page could be measured to score it.';
    } else {
      run.ok = true;
      run.score = result.overall;
      run.band = result.band;
      run.issues = mergeByRule(result.findings).length;
      run.critical = result.counts[4] ?? 0;

      if (email) {
        const last = earlier.find((r) => r.ok && r.report);
        const before = last?.report ? await getReport(last.report) : null;
        const mails = site.emails.map((to) => {
          const query = `m=${site.id}&t=${stopToken(site.id, to)}`;
          return weeklyMail({ site, to, result, before, reportUrl: `${base}/report/${result.id}`, stopUrl: `${base}/stop-reports?${query}`, stopPost: `${base}/api/weekly/stop?${query}` });
        });
        const { sent, error } = await sendMail(mails, `weekly/${result.id}`);
        run.sent = sent;
        if (error) run.note = `Email not sent: ${error}`;
      }
    }
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    run.note = why.slice(0, 160);
    await recordRun(runThatStopped({ id, url: site.url, goal: goal.name, startedAt, cancelled: false, error: why }, OURS));
  }

  await addRun(run);
  return run;
}
