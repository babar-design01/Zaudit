import { baseUrl, fromSchedule } from '@/lib/weekly/run';
import { isDue } from '@/lib/weekly/schedule';
import { listSites, listWeeklyRuns } from '@/lib/weekly/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Audits going at once. Each one is a browser on its own function. */
const AT_ONCE = 3;
/** No new audit starts after this, so the last ones finish inside the limit. The next day's job picks up the rest. */
const STOP_STARTING_MS = 200_000;

/**
 * GET /api/cron/weekly — run once a day by vercel.json.
 *
 * Finds the sites whose weekly audit is owed and hands each to its own function,
 * because one audit can take most of the time a function is allowed.
 */
export async function GET(request: Request) {
  if (!fromSchedule(request)) return new Response('Not found', { status: 404 });
  const startedAt = Date.now();
  const [sites, runs] = await Promise.all([listSites(), listWeeklyRuns()]);
  const due = sites.filter((s) => isDue(s, runs.get(s.id) ?? [], startedAt));
  const queue = [...due];
  const done: { id: string; status: number }[] = [];

  const worker = async () => {
    for (;;) {
      if (Date.now() - startedAt > STOP_STARTING_MS) return;
      const site = queue.shift();
      if (!site) return;
      const status = await fetch(`${baseUrl(request)}/api/cron/weekly/site`, {
        method: 'POST',
        headers: { authorization: request.headers.get('authorization') ?? '', 'content-type': 'application/json' },
        body: JSON.stringify({ id: site.id }),
      }).then((r) => r.status).catch(() => 0);
      done.push({ id: site.id, status });
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));

  const summary = { sites: sites.length, due: due.length, done, left: queue.length };
  console.log('weekly audits:', JSON.stringify(summary));
  return Response.json(summary);
}
