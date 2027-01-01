import { UnsafeUrlError } from '@/lib/audit/net';
import { ScanError, scanContrast, type ContrastScan } from '@/lib/tools/contrast-scan';
import { freeToolGuard } from '@/lib/tools/open-page';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/tools/contrast — { url } → every failing text colour pair on that
 * page. Free and without sign-up, so it is held to a few pages an hour per
 * visitor, and a page checked in the last ten minutes is answered from memory.
 */

const guard = freeToolGuard<ContrastScan>(6);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const raw = typeof body.url === 'string' ? body.url.trim().slice(0, 2000) : '';
  if (!raw) return Response.json({ error: 'Enter a website address, like example.com.' }, { status: 400 });

  const key = guard.key(raw);
  const hit = guard.cached(key);
  if (hit) return Response.json(hit);

  if (guard.limited(request)) {
    return Response.json({ error: `That's 6 pages this hour, the free limit. Try again later, or run a full audit for every check on one page.` }, { status: 429 });
  }

  try {
    const scan = await scanContrast(raw);
    guard.remember(key, scan);
    return Response.json(scan);
  } catch (err) {
    if (err instanceof UnsafeUrlError || err instanceof ScanError) return Response.json({ error: err.message }, { status: 400 });
    console.error('tools/contrast:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'That page could not be checked. It may block automated visits, or take too long to load.' }, { status: 502 });
  }
}
