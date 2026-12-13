import { stopEmails } from '@/lib/weekly/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const read = (request: Request) => {
  const q = new URL(request.url).searchParams;
  return { m: q.get('m') ?? '', t: q.get('t') ?? '', page: q.get('page') === '1' };
};

/** Opening the link only shows the page: mail scanners open every link, and they must not take people off the list. */
export function GET(request: Request) {
  const { m, t } = read(request);
  return new Response(null, { status: 303, headers: { Location: `/stop-reports?m=${encodeURIComponent(m)}&t=${encodeURIComponent(t)}` } });
}

/** POST /api/weekly/stop?m=&t= — from the page's button, or from a mail app's own "Unsubscribe". */
export async function POST(request: Request) {
  const { m, t, page } = read(request);
  const outcome = await stopEmails(m, t);
  if (page) return new Response(null, { status: 303, headers: { Location: `/stop-reports?done=${outcome}` } });
  return Response.json({ outcome });
}
