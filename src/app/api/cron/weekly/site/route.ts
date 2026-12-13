import { baseUrl, fromSchedule, runWeekly } from '@/lib/weekly/run';
import { dayKey, isDue } from '@/lib/weekly/schedule';
import { claim, getSite, listWeeklyRuns } from '@/lib/weekly/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** POST /api/cron/weekly/site  { id } — one site's weekly audit and email. Only the job above calls this. */
export async function POST(request: Request) {
  if (!fromSchedule(request)) return new Response('Not found', { status: 404 });
  const { id } = (await request.json().catch(() => ({}))) as { id?: unknown };
  const site = typeof id === 'string' ? await getSite(id) : null;
  if (!site) return Response.json({ error: 'No such site.' }, { status: 404 });

  // Read again rather than trusted: it may have been paused, or already run, since the list was made.
  const now = Date.now();
  const runs = (await listWeeklyRuns(site.id)).get(site.id) ?? [];
  if (!isDue(site, runs, now) || !(await claim(site.id, dayKey(now)))) return Response.json({ skipped: true });

  const run = await runWeekly(site, { auto: true, email: site.emails.length > 0, base: baseUrl(request) });
  return Response.json({ ok: run.ok, sent: run.sent, note: run.note });
}
