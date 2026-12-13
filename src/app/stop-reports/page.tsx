import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { PageHero, textLink } from '@/components/site/PageKit';
import { Button } from '@/components/ui';

export const metadata: Metadata = { title: 'Stop weekly emails | ProCurveUX', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * Where "Stop these emails" in a weekly email leads. It asks once more, because
 * mail scanners open every link and opening one must not take anyone off a list.
 */
export default async function StopReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const asked = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');
  const done = one(asked.done);
  const query = new URLSearchParams({ m: one(asked.m), t: one(asked.t), page: '1' });

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <SiteNav />
      <main id="main">
        {done === 'stopped' ? (
          <PageHero label="Weekly emails" title="You are off the list." intro="You will not get this website's weekly audit any more." />
        ) : done ? (
          <PageHero
            label="Weekly emails"
            title="That link no longer works."
            intro={
              <>
                You may already be off the list. If the emails keep coming, <a href="/contact" style={textLink}>tell us</a> and we will remove you.
              </>
            }
          />
        ) : (
          <PageHero label="Weekly emails" title="Stop these weekly emails?" intro="You will no longer get this website's weekly audit. Nothing else changes.">
            <form method="post" action={`/api/weekly/stop?${query}`}>
              <Button type="submit">Stop the emails</Button>
            </form>
          </PageHero>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
