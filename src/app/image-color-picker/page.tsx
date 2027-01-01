import { AuditUrlBox, JsonLd, PageHero, frame, textLink } from '@/components/site/PageKit';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteNav } from '@/components/site/SiteNav';
import { ImageColorPicker } from '@/components/tools/ImageColorPicker';
import { SITE, pageMetadata } from '@/lib/page-meta';

/*
 * `/image-color-picker`: a free supporting tool. Upload, drop or paste an image,
 * or enter a website address, and get a palette, each colour tied to a point you
 * can drag, with the contrast of every pair for text underneath.
 */

const TITLE = 'Free image color picker: get a palette from any photo or website | ProCurveUX';
const DESCRIPTION =
  'Get a palette of hex codes from any photo or website. See which colour pairs are readable as text, drag the pickers to choose your own, and copy the codes or CSS. Free.';

export const metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: '/image-color-picker' });

const app = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'ProCurveUX image color picker',
  url: `${SITE}/image-color-picker`,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const p = { margin: 0, maxWidth: '760px', font: '400 16px/28px var(--font-sans)', color: 'var(--ink-secondary)' } as const;

export default function ImageColorPickerPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--ink)' }}>
      <JsonLd data={app} />
      <SiteNav />

      <main id="main">
        <PageHero
          label="Free tools · Colour"
          title="Image color picker"
          intro="Get a colour palette from any photo or website, and see which pairs you can use for text. Drag the circles to pick the colours you want."
          trail={[{ name: 'Image color picker', path: '/image-color-picker' }]}
        />

        <section aria-label="Image color picker">
          <div style={{ ...frame, paddingBottom: '96px' }}>
            <ImageColorPicker />
          </div>
        </section>

        <section aria-labelledby="how-h">
          <div style={{ ...frame, paddingBottom: '96px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 id="how-h" style={{ margin: 0, font: '600 24px/32px var(--font-sans)', letterSpacing: '-0.015em' }}>
              How does it work?
            </h2>
            <p style={p}>
              The picker groups the pixels of your image by colour and finds the groups that cover the most of it. Each swatch is a real colour from the image, shown by a circle at the
              spot it came from. Drag a circle, or focus it and use the arrow keys, to take the colour from somewhere else.
            </p>
            <p style={p}>
              Enter a website address instead and we open the page in a browser and read the colours its styles paint at the top: backgrounds, text, borders and icons, most
              used first, each labelled with what it is used for. You get a picture of that part of the page too, so you can drag a circle onto a photo or gradient for
              colours the styles do not hold.
            </p>
            <p style={p}>
              Under the palette, every colour is tried as text on every other. A pair needs a contrast of 4.5:1 for body text and 3:1 for large text to pass WCAG AA. Select
              any pair to fine-tune it in the{' '}
              <a href="/color-contrast-checker" style={textLink}>
                color contrast checker
              </a>
              .
            </p>
            <p style={p}>
              Use the plus and minus buttons for between 3 and 10 colours. Copy the codes as a list or as CSS custom properties, ready to paste into a stylesheet.
            </p>
            <p style={p}>
              An uploaded image is read in your browser and is never sent anywhere. Colours that look good together often fail contrast, which is why the pairs are
              checked for you.
            </p>
          </div>
        </section>

        <AuditUrlBox title="Check how your site uses its colours." text="A ProCurveUX audit measures the contrast of every piece of text on the page, and names the element and the fix." />
      </main>

      <SiteFooter />
    </div>
  );
}
