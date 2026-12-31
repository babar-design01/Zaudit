import { AuditUrlBox, Band, JsonLd, PageHero, card, cardBody, cardTitle, cols, textLink } from './PageKit';
import { SiteFooter } from './SiteFooter';
import { SiteNav } from './SiteNav';

/** Every comparison page, so each one can point to the others. */
export const COMPARISONS = [
  { name: 'Lighthouse', path: '/compare/lighthouse' },
  { name: 'Microsoft Clarity', path: '/compare/clarity' },
];

type Card = { title: string; body: string };

export type Comparison = {
  /** As written in "ProCurveUX vs …". */
  rival: string;
  path: string;
  accent: string;
  intro: string;
  useRival: string;
  useUs: string;
  rows: { topic: string; rival: string; us: string }[];
  rivalBetter: { title: string; cards: Card[] };
  weAdd: { title: string; cards: Card[] };
  faqs: { q: string; a: string }[];
  box: { title: string; text: string };
};

const th = { padding: '16px 20px', textAlign: 'left' as const, font: '700 15px/22px var(--font-sans)', color: 'var(--ink)', borderBottom: '2px solid var(--ink)' };
const td = { padding: '16px 20px', verticalAlign: 'top' as const, font: '400 15px/24px var(--font-sans)', color: 'var(--ink-secondary)', borderBottom: '1px solid var(--border)' };
const hidden = { position: 'absolute' as const, width: '1px', height: '1px', overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' as const };

function Cards({ cards }: { cards: Card[] }) {
  return (
    <div style={cols(280)}>
      {cards.map((c) => (
        <div key={c.title} style={card}>
          <h3 style={cardTitle}>{c.title}</h3>
          <p style={cardBody}>{c.body}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * One "ProCurveUX vs …" page: the short answer, a side-by-side table, where the
 * other tool is better, what ProCurveUX adds, questions, and the URL box.
 *
 * Kept fair on purpose: every page names what the other tool does better.
 * Claims about ProCurveUX must hold in the engine; check them before adding one.
 */
export function ComparePage({ c }: { c: Comparison }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: c.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const others = COMPARISONS.filter((o) => o.path !== c.path);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <SiteNav />
      <main id="main">
        <JsonLd data={schema} />
        <PageHero label="Comparison" title={`ProCurveUX vs ${c.rival}:`} accent={c.accent} intro={c.intro} trail={[{ name: `ProCurveUX vs ${c.rival}`, path: c.path }]} />

        <Band id="short" label="The short answer" title="Which one should you use?">
          <div style={cols(320)}>
            <div style={card}>
              <h3 style={cardTitle}>Use {c.rival} when</h3>
              <p style={cardBody}>{c.useRival}</p>
            </div>
            <div style={{ ...card, borderColor: 'var(--blue)' }}>
              <h3 style={cardTitle}>Use ProCurveUX when</h3>
              <p style={cardBody}>{c.useUs}</p>
            </div>
          </div>
        </Band>

        <Band id="table" label="Side by side" title="What each one covers" tint>
          {/* Scrolls sideways on a phone, so it takes keyboard focus and has a name. */}
          <div role="region" aria-label="Comparison table" tabIndex={0} style={{ overflowX: 'auto', background: '#FFFFFF', border: '1px solid var(--border)', borderRadius: '8px' }}>
            <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse' }}>
              <caption style={hidden}>ProCurveUX and {c.rival} compared</caption>
              <thead>
                <tr>
                  <th scope="col" style={{ ...th, width: '22%' }}><span style={hidden}>Topic</span></th>
                  <th scope="col" style={th}>{c.rival}</th>
                  <th scope="col" style={th}>ProCurveUX</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r) => (
                  <tr key={r.topic}>
                    <th scope="row" style={{ ...td, font: '600 15px/24px var(--font-sans)', color: 'var(--ink)', textAlign: 'left' }}>{r.topic}</th>
                    <td style={td}>{r.rival}</td>
                    <td style={td}>{r.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Band>

        <Band id="rival-better" label={`Where ${c.rival} is better`} title={c.rivalBetter.title}>
          <Cards cards={c.rivalBetter.cards} />
        </Band>

        <Band id="procurveux-adds" label="What ProCurveUX adds" title={c.weAdd.title} tint>
          <Cards cards={c.weAdd.cards} />
          <p style={{ margin: 0, font: '400 15px/25px var(--font-sans)', color: 'var(--ink-muted)' }}>
            See what a report looks like in the <a href="/report/sample" style={textLink}>sample report</a>, or how the score is worked out in <a href="/blog/how-ux-audit-score-is-calculated" style={textLink}>how the UX score is calculated</a>.
          </p>
        </Band>

        <Band id="faq" label="Questions" title="Common questions">
          <dl style={{ margin: 0, display: 'flex', flexDirection: 'column', maxWidth: '820px' }}>
            {c.faqs.map((f, i) => (
              <div key={f.q} style={{ padding: '24px 0', borderTop: i === 0 ? '2px solid var(--ink)' : '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <dt style={{ font: '700 18px/26px var(--font-sans)', color: 'var(--ink)' }}>{f.q}</dt>
                <dd style={{ margin: 0, font: '400 16px/27px var(--font-sans)', color: 'var(--ink-secondary)' }}>{f.a}</dd>
              </div>
            ))}
          </dl>
          {others.length > 0 && (
            <p style={{ margin: 0, font: '400 15px/25px var(--font-sans)', color: 'var(--ink-muted)' }}>
              Also compared:{' '}
              {others.map((o, i) => (
                <span key={o.path}>
                  {i > 0 && ', '}
                  <a href={o.path} style={textLink}>ProCurveUX vs {o.name}</a>
                </span>
              ))}
              .
            </p>
          )}
        </Band>

        <AuditUrlBox title={c.box.title} text={c.box.text} />
      </main>
      <SiteFooter />
    </div>
  );
}
