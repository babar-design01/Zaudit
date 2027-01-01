import { UnsafeUrlError } from '@/lib/audit/net';
import { ScanError, freeToolGuard } from '@/lib/tools/open-page';
import { scanPalette, type PaletteScan } from '@/lib/tools/palette-scan';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/tools/palette — { url } → the colours that page uses, with a
 * picture of its top to pick more from. Free and without sign-up, so it is held
 * to a few pages an hour per visitor, and a recent page is answered from memory.
 */

const PER_HOUR = 6;
const guard = freeToolGuard<PaletteScan>(PER_HOUR);

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { url?: unknown };
  const raw = typeof body.url === 'string' ? body.url.trim().slice(0, 2000) : '';
  if (!raw) return Response.json({ error: 'Enter a website address, like example.com.' }, { status: 400 });

  const key = guard.key(raw);
  const hit = guard.cached(key);
  if (hit) return Response.json(hit);

  if (guard.limited(request)) {
    return Response.json({ error: `That's ${PER_HOUR} websites this hour, the free limit. Try again later, or upload a screenshot instead.` }, { status: 429 });
  }

  try {
    const scan = await scanPalette(raw);
    guard.remember(key, scan);
    return Response.json(scan);
  } catch (err) {
    if (err instanceof UnsafeUrlError || err instanceof ScanError) return Response.json({ error: err.message }, { status: 400 });
    console.error('tools/palette:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'That website could not be read. It may block automated visits, or take too long to load.' }, { status: 502 });
  }
}
