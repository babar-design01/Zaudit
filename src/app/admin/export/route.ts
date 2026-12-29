import { filterPeople, filterRuns, readFilters } from '@/components/admin/filters';
import { can, getAdmin } from '@/lib/admin';
import { listInbox } from '@/lib/inbox';
import { filterLeads, leadsFrom, leadsToCsv, listMarks, readLeadFilters } from '@/lib/leads';
import { listRuns, peopleToCsv, runsToCsv } from '@/lib/usage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /admin/export — the audits the page is showing, the people with `?view=visitors`, or the leads with `?view=leads`. */
export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams;
  const view = (['visitors', 'leads'] as const).find((v) => v === asked.get('view')) ?? 'audits';
  // A download is part of looking at that page, so it needs the same permission.
  if (!can(await getAdmin(), view)) return new Response('Not found', { status: 404 });
  const runs = await listRuns();
  let csv: string;
  if (view === 'leads') {
    const [inbox, marks] = await Promise.all([listInbox(), listMarks()]);
    csv = leadsToCsv(filterLeads(leadsFrom(runs, inbox, marks), readLeadFilters((name) => asked.get(name) ?? '')));
  } else {
    // Countries repeat, so they are read as a list; everything else is single.
    const filters = readFilters({ ...Object.fromEntries(asked), country: asked.getAll('country') });
    csv = view === 'visitors' ? peopleToCsv(filterPeople(runs, filters)) : runsToCsv(filterRuns(runs, filters));
  }
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="procurveux-${view}-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
