import { AuditUrlBox, Band, JsonLd, PageHero, card, cardBody, cardTitle, cols, textLink } from '@/components/site/PageKit';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { pageMetadata } from '@/lib/page-meta';
import { PLANS, priceOf } from '@/lib/plans';

export const metadata = pageMetadata({
  title: 'ProCurveUX vs Lighthouse: speed scores vs a UX audit | ProCurveUX',
  description: 'Lighthouse measures how fast and technically sound a page is. ProCurveUX checks whether visitors can use it and reach its goal. What each one covers, and when to use both.',
  path: '/compare/lighthouse',
});

/**
 * `/compare/lighthouse`: the first comparison page. People who already know
 * Lighthouse ask how ProCurveUX differs; the help centre answers in one line,
 * and this page answers properly.
 *
 * Kept fair on purpose: where Lighthouse is the better tool, the page says so.
 * Facts about ProCurveUX come from the engine (both tools run axe-core; the
 * engine does not run Lighthouse, its optional technical checks follow the same
 * guidance) and from `src/lib/plans.ts` for the price.
 */
const cheapest = priceOf([...PLANS].sort((a, b) => a.amount - b.amount)[0]);

const ROWS: { topic: string; lighthouse: string; procurveux: string }[] = [
  { topic: 'The question it answers', lighthouse: 'How fast, accessible and technically sound is this page?', procurveux: 'Can visitors use this page and do what it is for?' },
  { topic: 'Made by', lighthouse: 'Google. Free and open source.', procurveux: `ProCurveUX. Your first audit is free, then plans start at ${cheapest} a month.` },
  { topic: 'What you get', lighthouse: 'Four scores: Performance, Accessibility, Best Practices and SEO.', procurveux: 'One UX score from 0 to 100, built from 10 areas such as usability, navigation, visual hierarchy, content and conversion.' },
  { topic: 'Speed', lighthouse: 'Detailed lab metrics: Largest Contentful Paint, Total Blocking Time, layout shift, plus what slows the page down.', procurveux: 'What a visitor feels: whether the first screen arrives quickly, holds still and answers a press.' },
  { topic: 'Accessibility', lighthouse: 'Automated rules from axe-core.', procurveux: 'The same axe-core rules, plus checks measured in the rendered page, such as whether keyboard focus is visible and whether buttons stand out from their background.' },
  { topic: 'Design and usability', lighthouse: 'Not covered.', procurveux: 'Visual hierarchy, call-to-action prominence, navigation, form feedback, clear copy and UX laws.' },
  { topic: 'Conversion', lighthouse: 'Not covered.', procurveux: 'Fixes are ranked by the goal you pick for the page, such as signups, sales or enquiries.' },
  { topic: 'Each finding shows', lighthouse: 'The failing audit and the elements involved.', procurveux: 'The element on a screenshot, what was measured, the rule behind it and the fix.' },
  { topic: 'Where it runs', lighthouse: 'Chrome DevTools, PageSpeed Insights or the command line.', procurveux: 'In your browser at procurveux.com. Paste a URL; nothing to install.' },
  { topic: 'Sharing', lighthouse: 'HTML or JSON report.', procurveux: 'A report link and a PDF you can send to a team or client.' },
];

const LIGHTHOUSE_BETTER = [
  { title: 'Finding why a page is slow', body: 'Lighthouse breaks loading down into metrics and names the scripts, images and fonts that hold it up. ProCurveUX tells you a page feels slow; Lighthouse tells you what to change in the code.' },
  { title: 'SEO and best-practice basics', body: 'Crawlable links, meta descriptions, valid structured data, HTTPS and console errors. Lighthouse covers them in more depth.' },
  { title: 'Checks in your build pipeline', body: 'Lighthouse CI can fail a build when a score drops. ProCurveUX is a report for people, not a test step.' },
];

const PROCURVEUX_ADDS = [
  { title: 'Whether the page works for people', body: 'A page can score 100 in Lighthouse and still bury its main button, use a menu nobody understands or hide the price until the last step. Those are the problems ProCurveUX looks for.' },
  { title: 'Fixes in the order that matters', body: 'Tell it what the page is for and the findings are ranked by how much each one gets in the way of that goal, and how much work it is to fix.' },
  { title: 'Findings anyone can act on', body: 'Each issue is marked on a screenshot with the rule and the fix in plain language, so a founder, designer or client can follow it without reading code.' },
];

const FAQS = [
  {
    q: 'Is a high Lighthouse score enough?',
    a: 'It means the page is fast and technically sound, which matters. It does not tell you whether visitors understand the page, find the main action or finish a form. Use Lighthouse for the first question and a UX audit for the second.',
  },
  {
    q: 'Does a Lighthouse accessibility score of 100 mean my site is accessible?',
    a: 'No. Automated tools, Lighthouse and ProCurveUX included, catch part of the WCAG guidelines. Keyboard use, screen reader flow and clear wording still need a person to check.',
  },
  {
    q: 'Does ProCurveUX run Lighthouse?',
    a: 'No. ProCurveUX loads the page in a real browser and runs its own checks. Its optional technical checks for secure serving, metadata and broken links follow the same guidance Lighthouse uses.',
  },
  {
    q: 'Should I use both?',
    a: 'Yes, if you can. Run Lighthouse when you work on speed and SEO. Run ProCurveUX when you want to know what is stopping visitors from signing up, buying or getting in touch.',
  },
];

const th = { padding: '16px 20px', textAlign: 'left' as const, font: '700 15px/22px var(--font-sans)', color: 'var(--ink)', borderBottom: '2px solid var(--ink)' };
const td = { padding: '16px 20px', verticalAlign: 'top' as const, font: '400 15px/24px var(--font-sans)', color: 'var(--ink-secondary)', borderBottom: '1px solid var(--border)' };

export default function CompareLighthousePage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <SiteNav />
      <main id="main">
        <JsonLd data={schema} />
        <PageHero
          label="Comparison"
          title="ProCurveUX vs Lighthouse:"
          accent="two different questions."
          intro="Lighthouse tells you how fast and technically sound a page is. ProCurveUX tells you whether visitors can use it and reach its goal. Most teams need both answers."
          trail={[{ name: 'ProCurveUX vs Lighthouse', path: '/compare/lighthouse' }]}
        />

        {/* the short answer */}
        <Band id="short" label="The short answer" title="Which one should you use?">
          <div style={cols(320)}>
            <div style={card}>
              <h3 style={cardTitle}>Use Lighthouse when</h3>
              <p style={cardBody}>You want to make a page load faster, check SEO basics, or stop a release that makes performance worse.</p>
            </div>
            <div style={{ ...card, borderColor: 'var(--blue)' }}>
              <h3 style={cardTitle}>Use ProCurveUX when</h3>
              <p style={cardBody}>The page is fast enough but visitors still leave, and you want to know what in the design, content or flow is stopping them.</p>
            </div>
          </div>
        </Band>

        {/* side by side */}
        <Band id="table" label="Side by side" title="What each one covers" tint>
          {/* Scrolls sideways on a phone, so it takes keyboard focus and has a name. */}
          <div role="region" aria-label="Comparison table" tabIndex={0} style={{ overflowX: 'auto', background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: '8px' }}>
            <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse' }}>
              <caption style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>ProCurveUX and Lighthouse compared</caption>
              <thead>
                <tr>
                  <th scope="col" style={{ ...th, width: '22%' }}><span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)' }}>Topic</span></th>
                  <th scope="col" style={th}>Lighthouse</th>
                  <th scope="col" style={th}>ProCurveUX</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r.topic}>
                    <th scope="row" style={{ ...td, font: '600 15px/24px var(--font-sans)', color: 'var(--ink)', textAlign: 'left' }}>{r.topic}</th>
                    <td style={td}>{r.lighthouse}</td>
                    <td style={td}>{r.procurveux}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>

        {/* fair to both */}
        <Band id="lighthouse-better" label="Where Lighthouse is better" title="Keep Lighthouse for these">
          <div style={cols(280)}>
            {LIGHTHOUSE_BETTER.map((c) => (
              <div key={c.title} style={card}>
                <h3 style={cardTitle}>{c.title}</h3>
                <p style={cardBody}>{c.body}</p>
              </div>
            ))}
          </div>
        </Band>

        <Band id="procurveux-adds" label="What ProCurveUX adds" title="What a speed score cannot see" tint>
          <div style={cols(280)}>
            {PROCURVEUX_ADDS.map((c) => (
              <div key={c.title} style={card}>
                <h3 style={cardTitle}>{c.title}</h3>
                <p style={cardBody}>{c.body}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, font: '400 15px/25px var(--font-sans)', color: 'var(--ink-muted)' }}>
            See what a report looks like in the <a href="/report/sample" style={textLink}>sample report</a>, or how the score is worked out in <a href="/blog/how-ux-audit-score-is-calculated" style={textLink}>how the UX score is calculated</a>.
          </p>
        </Band>

        <Band id="faq" label="Questions" title="Common questions">
          <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', maxWidth: '820px' }}>
            {FAQS.map((f, i) => (
              <div key={f.q} style={{ padding: '24px 0', borderTop: i === 0 ? '2px solid var(--ink)' : '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <dt style={{ font: '700 18px/26px var(--font-sans)', color: 'var(--ink)' }}>{f.q}</dt>
                <dd style={{ margin: 0, font: '400 16px/27px var(--font-sans)', color: 'var(--ink-secondary)' }}>{f.a}</dd>
              </div>
            ))}
          </dl>
        </Band>

        <AuditUrlBox title="Already ran Lighthouse? Now check the experience." text="Paste a URL. In about a minute you get a UX score and a ranked list of fixes, each with the element, the rule and what to change." />
      </main>
      <SiteFooter />
    </div>
  );
}
