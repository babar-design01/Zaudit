import type { Post } from '../blog';

/*
 * Facts from Google Analytics Help, "[GA4] Engagement rate and bounce rate"
 * (engaged session: longer than 10 seconds, a key event, or 2+ page or screen
 * views; bounce rate = share of sessions not engaged), and Nielsen Norman Group,
 * "How Long Do Users Stay on Web Pages?" (Jakob Nielsen, 11 Sep 2011). Both read
 * 31 Dec 2026. LCP and CLS thresholds from web.dev.
 *
 * Every ProCurveUX check named here exists in src/lib/audit/catalog. Written to
 * be republished elsewhere with a canonical link back to this page.
 */
export const post: Post = {
  slug: 'why-is-my-bounce-rate-high',
  title: 'Why is your bounce rate high? Eight UX causes and fixes',
  seoTitle: 'Why Is My Bounce Rate High? 8 UX Causes and How to Fix Them',
  description:
    'In GA4, a bounce is a visit that never engages. The eight page problems that cause most of them, how to spot each one, and what to change first.',
  date: '2026-12-31',
  category: 'Conversion',
  tags: ['Bounce rate', 'Conversion', 'GA4'],
  author: 'muhammad-babar',
  cover: 'conversion',
  body: [
    {
      type: 'answer',
      text: 'In Google Analytics 4, bounce rate is the share of sessions that were not engaged: the visitor stayed 10 seconds or less, viewed only one page and did nothing you count as a key event. A high bounce rate usually means the page failed in its first few seconds. The usual causes are a page that does not match what brought people there, an unclear first screen, a main action hidden below the fold, text that is hard to read, a page that jumps or loads slowly, controls that are hard to use on a phone, and pop-ups that cover the content.',
    },
    {
      type: 'p',
      text: 'A high bounce rate is a symptom, not a diagnosis. Analytics tells you that people left. It does not tell you why. This article covers what the number actually measures in GA4, when a high number is fine, and the eight page problems behind most bounces, with a way to check each one and a fix.',
    },

    { type: 'h2', text: 'What bounce rate means in GA4' },
    {
      type: 'p',
      text: 'Google defines an engaged session as one that lasts longer than 10 seconds, has a key event, or has 2 or more page or screen views. Any one of the three is enough. Bounce rate is the percentage of sessions that were not engaged, so it is the opposite of engagement rate.',
    },
    {
      type: 'p',
      text: 'This is different from the older Universal Analytics, which counted any single-page visit as a bounce. In GA4, someone who reads one article for three minutes and leaves is not a bounce. So a high GA4 bounce rate is a stronger signal than it used to be: those visitors gave the page 10 seconds or less.',
    },
    {
      type: 'tip',
      label: 'Why the first 10 seconds matter.',
      text: 'Nielsen Norman Group found that the first 10 seconds of a page visit are critical to the decision to stay or leave, and that once people stay about 30 seconds, there is a fair chance they stay much longer. Its advice: communicate your value proposition within 10 seconds.',
    },

    { type: 'h2', text: 'When a high bounce rate is fine' },
    {
      type: 'list',
      items: [
        { lead: 'The page answered the question.', text: 'A visitor who finds your opening hours or phone number in five seconds and leaves got what they came for.' },
        { lead: 'The action happens off the page.', text: 'If people call, open a map or click to another site and you do not track that as a key event, a successful visit looks like a bounce.' },
        { lead: 'The traffic was never yours.', text: 'Bots, wrong-intent search terms and broad social posts bring visitors who were never going to stay.' },
      ],
    },
    {
      type: 'p',
      text: 'So do not compare your number with an industry average. Compare your own landing pages with each other, and the same page before and after a change. The pages that matter are the ones with high traffic, a high bounce rate and a job to do, such as a signup, a demo request or a sale.',
    },

    { type: 'h2', text: 'The eight UX causes of a high bounce rate' },

    { type: 'h3', text: '1. The page does not match what brought them' },
    {
      type: 'p',
      text: 'The ad promised a price and the page opens with a mission statement. The search result said "free template" and the page asks for an email first. When the first screen does not continue the conversation the visitor started, they assume they are in the wrong place.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Repeat the words from the ad or search result in the headline. Send each campaign to the page that answers it, not to the homepage.',
    },

    { type: 'h3', text: '2. The first screen does not say what you do' },
    {
      type: 'p',
      text: 'A clever headline that needs a second read loses people inside the 10-second window. So does a hero that is all image and no words. Read your first screen as a stranger: can you tell what this is, who it is for and what to do next?',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'State the outcome in plain words in the headline, put the proof right under it, and give one thing clear priority. Our article on [full-page audits](/blog/full-page-ux-audit-above-the-fold) covers what belongs above the fold.',
    },

    { type: 'h3', text: '3. The main action is below the fold' },
    {
      type: 'p',
      text: 'If the button people came for only appears after scrolling, many never see it, especially on a phone where the first screen is short. Two buttons of equal weight side by side cause a similar stall: the visitor has to decide which one matters.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Put one primary action in the first screen at desktop and mobile sizes, and make every other action look clearly secondary.',
    },

    { type: 'h3', text: '4. The text is hard to read' },
    {
      type: 'p',
      text: 'Light grey text on white, text over busy photos and small body text on phones all make reading feel like work. WCAG 2.2 asks for a contrast ratio of at least 4.5:1 for normal text and 3:1 for large text.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Darken body text until it passes, put text over images on a solid or shaded panel, and keep phone body text at a comfortable size. Our guide to [colour contrast ratios](/blog/color-contrast-ratio-wcag) shows how to check and fix each case.',
    },

    { type: 'h3', text: '5. The page jumps while it loads' },
    {
      type: 'p',
      text: 'Someone starts reading, an image or a banner loads above the text, and the paragraph moves away. Or they tap a link and hit something else. Google measures this as Cumulative Layout Shift, and 0.1 or less is good.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Give images and embeds a width and height, and reserve space for banners before they arrive. Our article on [fixing layout shift](/blog/cumulative-layout-shift-fix) has the causes and code.',
    },

    { type: 'h3', text: '6. The first screen takes too long to appear' },
    {
      type: 'p',
      text: 'A blank or half-drawn page uses up the first seconds of the visit before the visitor has seen anything. Google measures this as Largest Contentful Paint, and 2.5 seconds or less is good.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Compress and correctly size the hero image, load images further down the page lazily, and cut scripts the first screen does not need.',
    },

    { type: 'h3', text: '7. The page is hard to use on a phone' },
    {
      type: 'p',
      text: 'Links packed close together, a page that scrolls sideways, form fields that zoom the page when tapped, and a navigation that does not collapse all push mobile visitors out. WCAG 2.2 sets 24 by 24 CSS pixels as the minimum target size at level AA, and larger is easier.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Test the page on a real phone, not only a narrow desktop window. Our guide to [tap target sizes](/blog/tap-target-size-guidelines) covers sizes and spacing.',
    },

    { type: 'h3', text: '8. Pop-ups and pinned bars cover the content' },
    {
      type: 'p',
      text: 'A newsletter pop-up on arrival, a cookie banner, a chat bubble and a sticky header can together cover a large part of a phone screen before the visitor has read a line. If the pop-up is also hard to close, many people close the tab instead.',
    },
    {
      type: 'p',
      lead: 'Fix:',
      text: 'Delay sign-up pop-ups until the visitor has shown interest, make every overlay easy to dismiss, and keep pinned bars thin on phones.',
    },

    { type: 'h2', text: 'How to find which cause is yours' },
    {
      type: 'list',
      ordered: true,
      items: [
        { lead: 'Rank landing pages.', text: 'In GA4, compare engagement rate by landing page and pick the pages with the most sessions and the lowest engagement.' },
        { lead: 'Split by device.', text: 'If mobile engagement is far below desktop on the same page, start with causes 3, 4 and 7.' },
        { lead: 'Split by source.', text: 'If one campaign or search term bounces far more than others, start with cause 1.' },
        { lead: 'Look at the page as a visitor.', text: 'Open it on a phone, on a normal connection, with no cache, and watch the first 10 seconds.' },
        { lead: 'Audit the page.', text: 'An automated UX audit checks causes 2 to 8 in a minute, so you can spend your time on the fixes.' },
      ],
    },

    {
      type: 'faq',
      items: [
        {
          q: 'What is a good bounce rate?',
          a: 'There is no single good number. A contact page and a pricing page do different jobs. Compare your own landing pages with each other, and track the same page before and after each change.',
        },
        {
          q: 'Why did my bounce rate change when I moved to GA4?',
          a: 'GA4 measures it differently. Universal Analytics counted any single-page visit as a bounce. GA4 counts a visit as a bounce only if it lasted 10 seconds or less, had one page view and no key event.',
        },
        {
          q: 'Does a high bounce rate hurt SEO?',
          a: 'Google has not said it uses GA4 bounce rate for ranking. The causes behind it, such as slow loading and a page that does not answer the search, are what matter for search and for visitors.',
        },
        {
          q: 'Can a UX audit lower bounce rate?',
          a: 'An audit finds the problems; fixing them is what moves the number. Fix the issues on your highest-traffic landing pages first, then compare engagement over the following weeks.',
        },
      ],
    },
  ],
  sources: [
    {
      title: '[GA4] Engagement rate and bounce rate',
      publisher: 'Google Analytics Help',
      note: 'engaged session and bounce rate definitions; read 31 December 2026',
      url: 'https://support.google.com/analytics/answer/12195621?hl=en',
    },
    {
      title: 'How Long Do Users Stay on Web Pages?',
      publisher: 'Nielsen Norman Group',
      note: 'Jakob Nielsen, 11 September 2011',
      url: 'https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/',
    },
    {
      title: 'Largest Contentful Paint (LCP)',
      publisher: 'web.dev (Google)',
      note: '2.5 seconds or less is good',
      url: 'https://web.dev/articles/lcp',
    },
    {
      title: 'Cumulative Layout Shift (CLS)',
      publisher: 'web.dev (Google)',
      note: '0.1 or less is good',
      url: 'https://web.dev/articles/cls',
    },
    {
      title: 'Web Content Accessibility Guidelines (WCAG) 2.2',
      publisher: 'W3C',
      note: 'contrast (1.4.3) and target size (2.5.8)',
      url: 'https://www.w3.org/TR/WCAG22/',
    },
  ],
  cta: {
    title: 'Find out why visitors leave your page',
    text: 'Paste your URL into ProCurveUX for a free audit. In about a minute it checks your first screen, main action, contrast, layout shift, load time, tap targets and overlays at desktop and mobile sizes, and ranks what to fix first.',
  },
};
