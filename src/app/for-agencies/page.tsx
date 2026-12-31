import { AuditUrlBox, Band, JsonLd, PageHero, card, cardBody, cardTitle, cols, primaryButton, textLink } from '@/components/site/PageKit';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { pageMetadata } from '@/lib/page-meta';
import { planRequestHref } from '@/lib/plan-request';
import { PLANS, priceOf } from '@/lib/plans';

export const metadata = pageMetadata({
  title: 'UX audits for agencies and freelance designers | ProCurveUX',
  description: 'Audit a prospect’s site before the first call and bring their own issues, each with the element, the rule behind it and the fix. 40 audits a month on the Agency plan.',
  path: '/for-agencies',
});

/**
 * `/for-agencies`: the page for the plan's first audience, small agencies and
 * freelance designers (positioning doc, 30 Dec 2026: "Win the pitch with a UX
 * audit in 60 seconds").
 *
 * Says only what is true today: plans are requested and switched on by hand
 * (no checkout yet), the PDF is the report's print-to-PDF, reports carry the
 * ProCurveUX name (white-label is planned, not built), and pages behind a login
 * cannot be audited. Prices and audit counts come from `src/lib/plans.ts`.
 */
const pro = PLANS.find((p) => p.name === 'Pro')!;
const agency = PLANS.find((p) => p.name === 'Agency')!;
const perAudit = (p: typeof agency) => `$${(p.amount / 100 / p.auditsPerMonth).toFixed(2)}`;

const MOMENTS = [
  { title: 'Before a pitch', body: 'Audit the prospect’s site the day before. Open the call with three problems on their own pages, the rule each one breaks and what fixing it would take.' },
  { title: 'At a redesign kickoff', body: 'Get a baseline score and a list of issues in a minute, so the brief starts from evidence and you can show the score move after launch.' },
  { title: 'When a client asks what is wrong', body: '“Our site isn’t converting” becomes a ranked list of fixes, ordered by the goal of the page and the effort each one takes.' },
  { title: 'Before handover', body: 'A last check for contrast, labels, tap targets, focus and layout shift on desktop and mobile, before the client finds them.' },
];

const TRUST = [
  { title: 'The rule behind every finding', body: 'Each issue cites its source: WCAG 2.2, Nielsen’s heuristics, Fitts’s law and others. Clients argue with opinions; they do not argue with a cited rule.' },
  { title: 'Marked on their own page', body: 'Findings are drawn on a screenshot of the client’s site, at desktop and mobile sizes, with what was measured and what it should be.' },
  { title: 'Honest about judgement calls', body: 'Where a person needs to decide, the report says “needs manual review” instead of guessing. Your expertise stays the point of the meeting.' },
  { title: 'Ready to send', body: 'Share the report link or save it as a PDF. The free audit includes the PDF too, so you can try the whole flow first.' },
];

const FAQS = [
  { q: 'Can I audit a site I do not own?', a: 'Yes. ProCurveUX audits any public page, so you can check a prospect’s or a competitor’s site before you talk to them. Nothing is installed on the site.' },
  { q: 'Can I put my own logo on the report?', a: 'Not yet. Reports carry the ProCurveUX name today. White-label reports for the Agency plan are on the roadmap.' },
  { q: 'Can it audit pages behind a login?', a: 'Not yet. It audits public pages only. For work in progress, use a staging site on a public address.' },
  { q: 'Does it replace our own UX review?', a: 'No. It covers the measurable half in a minute, such as contrast, tap targets, labels and layout, so your team spends its time on the judgement calls clients pay you for.' },
  { q: 'How do I start a plan?', a: 'Choose a plan and send the short form. We switch the plan on by hand and confirm by email. Self-serve checkout is coming.' },
];

export default function ForAgenciesPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const ghost = { ...primaryButton, background: 'transparent', color: 'var(--ink)', boxShadow: 'inset 0 0 0 1px var(--ink)' };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <SiteNav />
      <main id="main">
        <JsonLd data={schema} />
        <PageHero
          label="For agencies and freelance designers"
          title="Win the pitch"
          accent="with a UX audit in 60 seconds."
          intro="Audit a prospect’s site before the first call and bring their own issues, each with the element, the rule behind it and the fix. Clients trust evidence more than opinions."
          trail={[{ name: 'For agencies', path: '/for-agencies' }]}
        >
          <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <a href="/?audit=1" data-cta="primary" style={primaryButton}>Run a free audit</a>
            <a href="#plans" style={ghost}>See agency plans</a>
          </div>
        </PageHero>

        <Band id="moments" label="Where it fits" title="Four moments in an agency week">
          <div style={cols(240)}>
            {MOMENTS.map((m) => (
              <div key={m.title} style={card}>
                <h3 style={cardTitle}>{m.title}</h3>
                <p style={cardBody}>{m.body}</p>
              </div>
            ))}
          </div>
        </Band>

        <Band id="trust" label="The report" title="Built to be shown to clients" intro="Every report is something you can put on screen in a client meeting without editing it first." tint>
          <div style={cols(240)}>
            {TRUST.map((t) => (
              <div key={t.title} style={card}>
                <h3 style={cardTitle}>{t.title}</h3>
                <p style={cardBody}>{t.body}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, font: '400 15px/25px var(--font-sans)', color: 'var(--ink-muted)' }}>
            Judge it yourself: open the <a href="/report/sample" style={textLink}>sample report</a>.
          </p>
        </Band>

        <Band id="plans" label="Plans" title="Priced for agencies that audit every week">
          <div style={cols(300)}>
            {[pro, agency].map((p) => (
              <div key={p.id} style={{ ...card, gap: '16px', borderColor: p === agency ? 'var(--blue)' : 'var(--border)' }}>
                <h3 style={cardTitle}>{p.name}</h3>
                <p style={{ margin: 0, display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                  <span style={{ font: '500 40px/1 var(--font-sans)', letterSpacing: '-0.03em' }}>{priceOf(p)}</span>
                  <span style={{ font: '400 15px/22px var(--font-sans)', color: 'var(--ink-muted)' }}>a month</span>
                </p>
                <p style={cardBody}>
                  {p.auditsPerMonth} audits a month, about {perAudit(p)} each. {p.summary}.
                </p>
                <a href={planRequestHref(p)} style={{ ...(p === agency ? primaryButton : ghost), alignSelf: 'flex-start' }}>Get {p.name}</a>
              </div>
            ))}
          </div>
          <p style={{ margin: 0, font: '400 15px/25px var(--font-sans)', color: 'var(--ink-muted)' }}>
            Every plan includes every check on desktop and mobile, all findings ranked with fixes, annotated screenshots and PDF export. Not sure yet? <a href="/?audit=1" style={textLink}>Run a free audit first</a>.
          </p>
        </Band>

        <Band id="team" label="Who is behind it" title="Made by a design agency, for design agencies" tint>
          <p style={{ margin: 0, maxWidth: '760px', font: '400 17px/29px var(--font-sans)', color: 'var(--ink-secondary)' }}>
            ProCurveUX is built by the product designers at ZeeFrames: 8+ years, 300+ projects and 20+ industries. Every check follows a published standard, from WCAG 2.2 to Nielsen’s heuristics. <a href="/about" style={textLink}>How it works and what it checks</a>.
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

        <AuditUrlBox title="Try it on your next prospect." text="Paste their URL. In about a minute you have a UX score and a ranked list of issues to open the conversation with." />
      </main>
      <SiteFooter />
    </div>
  );
}
