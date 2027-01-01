import { UnsafeUrlError } from '@/lib/audit/net';
import { ScanError, scanContrast, type ContrastScan } from '@/lib/tools/contrast-scan';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/tools/contrast — { url } → every failing text colour pair on that
 * page. Free and without sign-up, so it is held to a few pages an hour per
 * visitor, and a page checked in the last ten minutes is answered from memory.
 */

const HOUR = 60 * 60_000;
const PER_HOUR = 6;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < HOUR);
  if (recent.length >= PER_HOUR) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

const cache = new Map<string, { at: number; scan: ContrastScan }>();
const FRESH = 10 * 60_000;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const raw = typeof body.url === 'string' ? body.url.trim().slice(0, 2000) : '';
  if (!raw) return Response.json({ error: 'Enter a website address, like example.com.' }, { status: 400 });

  const key = raw.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < FRESH) return Response.json(hit.scan);

  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0] || 'local';
  if (limited(ip)) {
    return Response.json(
      { error: `That's ${PER_HOUR} pages this hour, the free limit. Try again later, or run a full audit for every check on one page.` },
      { status: 429 },
    );
  }

  try {
    const scan = await scanContrast(raw);
    cache.set(key, { at: Date.now(), scan });
    if (cache.size > 500) cache.delete(cache.keys().next().value as string);
    return Response.json(scan);
  } catch (err) {
    if (err instanceof UnsafeUrlError || err instanceof ScanError) return Response.json({ error: err.message }, { status: 400 });
    console.error('tools/contrast:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'That page could not be checked. It may block automated visits, or take too long to load.' }, { status: 502 });
  }
}
