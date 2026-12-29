import { can, getAdmin } from '@/lib/admin';
import { baseUrl, runWeekly } from '@/lib/weekly/run';
import { getSite } from '@/lib/weekly/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** POST /admin/weekly/run  { id, email } — "Audit now". Under /admin because that is where the admin cookie is sent. */
export async function POST(request: Request) {
  if (!can(await getAdmin(), 'weekly', 'edit')) return new Response('Not found', { status: 404 });
  const body = (await request.json().catch(() => ({}))) as { id?: unknown; email?: unknown };
  const site = typeof body.id === 'string' ? await getSite(body.id) : null;
  if (!site) return Response.json({ error: 'That website is no longer on the list.' }, { status: 404 });
  const run = await runWeekly(site, { auto: false, email: body.email === true && site.emails.length > 0, base: baseUrl(request) });
  return Response.json({ run });
}
