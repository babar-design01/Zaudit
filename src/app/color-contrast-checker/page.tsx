import { AuditUrlBox, JsonLd, PageHero, frame, textLink } from '@/components/site/PageKit';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { ContrastChecker } from '@/components/tools/ContrastChecker';
import { SITE, pageMetadata } from '@/lib/page-meta';

/*
 * `/color-contrast-checker`: a free supporting tool. Two colours, the WCAG
 * contrast ratio, a preview, and a short note on how the levels work.
 */

const TITLE = 'Free color contrast checker (WCAG AA and AAA) | ProCurveUX';
const DESCRIPTION =
  'Check any two colours against WCAG 2.2 AA and AAA, or enter a page address to find every piece of text on it that fails, with the nearest colour that passes. Free, no sign-up.';

export const metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: '/color-contrast-checker' });

const app = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'ProCurveUX color contrast checker',
  url: `${SITE}/color-contrast-checker`,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const p = { margin: 0, maxWidth: '760px', font: '400 16px/28px var(--font-sans)', color: 'var(--ink-secondary)' } as const;

export default function ColorContrastCheckerPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <JsonLd data={app} />
      <SiteNav />

      <main id="main">
        <PageHero
          label="Free tools · Contrast"
          title="Color contrast checker"
          intro="Check two colours against WCAG AA and AAA, or enter a page address and we will find every piece of text on it that fails."
          trail={[{ name: 'Color contrast checker', path: '/color-contrast-checker' }]}
        />

        <section aria-label="Contrast checker">
          <div style={{ ...frame, paddingBottom: '96px' }}>
            <ContrastChecker />
          </div>
        </section>

        <section aria-labelledby="how-h">
          <div style={{ ...frame, paddingBottom: '96px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 id="how-h" style={{ margin: 0, font: '600 24px/32px var(--font-sans)', letterSpacing: '-0.015em' }}>
              How does it work?
            </h2>
            <p style={p}>
              The ratio compares how light the two colours are, using the relative luminance formula in the Web Content Accessibility Guidelines (WCAG). It runs from 1:1, the same colour
              twice, to 21:1, black on white.
            </p>
            <p style={p}>
              <strong style={{ color: 'var(--ink)' }}>Level AA</strong> asks for at least 4.5:1 for normal text and 3:1 for large text, which is 24px and up, or 18.66px and up in bold.
              Icons, input borders and other controls need 3:1 too.
            </p>
            <p style={p}>
              <strong style={{ color: 'var(--ink)' }}>Level AAA</strong> asks for at least 7:1 for normal text and 4.5:1 for large text.
            </p>
            <p style={p}>
              <strong style={{ color: 'var(--ink)' }}>A whole page</strong> loads your page in a real browser, the way the ProCurveUX audit does, and measures every piece of text
              against its actual background. Failures are grouped by colour pair, so one change to your stylesheet can fix many of them. Text on images or gradients can&apos;t be measured
              this way and is counted separately.
            </p>
            <p style={p}>
              When a pair fails, the checker suggests the nearest text colour that passes: the same hue, only lighter or darker. For more on the rules and common fixes, read{' '}
              <a href="/blog/color-contrast-ratio-wcag" style={textLink}>
                colour contrast ratios: what WCAG requires
              </a>{' '}
              or the{' '}
              <a href="/accessibility-checklist" style={textLink}>
                WCAG 2.2 AA checklist
              </a>
              .
            </p>
          </div>
        </section>

        <AuditUrlBox title="Check every colour pair on your page at once." text="A ProCurveUX audit measures the contrast of every piece of text on the page, and names the element and the fix." />
      </main>

      <SiteFooter />
    </div>
  );
}
