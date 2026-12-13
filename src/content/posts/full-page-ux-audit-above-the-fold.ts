import type { CoverBars, Post } from '../blog';

/*
 * NN/g "Scrolling and Attention" (2018 data: 57% / 17% / 26%, 74% in the first
 * two screenfuls), WCAG 2.2 conformance requirement "Full pages", MDN on
 * animation-timeline. All read 30 Nov 2026. The 9 and 14 of 17 figures are our
 * own QA: a planted test page before the change, and a rebuilt one after it.
 */
export const post: Post = {
  slug: 'full-page-ux-audit-above-the-fold',
  title: 'Why a UX audit has to check the whole page',
  seoTitle: 'Above the Fold vs Full Page: What a UX Audit Should Check',
  description:
    'Visitors spend 57% of their time above the fold and the rest below it. Forms, footers and FAQs hold the failures a first-screen audit never sees.',
  date: '2026-12-13',
  category: 'UX audits',
  tags: ['UX audit', 'Accessibility', 'Above the fold'],
  author: 'muhammad-babar',
  cover: 'fullpage',
  body: [
    {
      type: 'answer',
      text: "A UX audit has to check the whole page because most of what people fill in, tap and read sits below the first screen. NN/g's eyetracking found visitors spend 57% of their viewing time above the fold, which leaves 43% below it. WCAG only lets a page conform as a whole. ProCurveUX now checks accessibility, forms, links and content down the full page, and keeps only first-impression checks, like the main call to action, on the first screen.",
    },
    {
      type: 'p',
      text: "Our first engine only reported problems inside the first 1440×900 screen. The reasoning was sound on paper: that screen gets the most attention, and keeping every finding inside one screenshot made the report easy to read. In practice it meant the audit was blind to the parts of a page where people actually do things.",
    },

    { type: 'h2', text: 'Where attention actually goes' },
    {
      type: 'p',
      text: "NN/g's 2018 scrolling study found that people spent about 57% of their page-viewing time above the fold, about 17% on the second screenful and the remaining 26% further down. In 2010 the share above the fold had been 80%. Pages got longer and people scroll more. The first two screenfuls still took 74% of the time, but a quarter of attention lands on everything after that.",
    },
    {
      type: 'table',
      caption: 'Share of page-viewing time by screenful. Source: NN/g, Scrolling and Attention',
      head: ['Part of the page', 'Viewing time'],
      rows: [
        ['First screen (above the fold)', 'About 57%'],
        ['Second screen', 'About 17%'],
        ['Everything below that', 'About 26%'],
      ],
    },

    { type: 'h2', text: 'What lives below the fold' },
    {
      type: 'list',
      items: [
        { lead: 'Forms.', text: 'Newsletter sign-ups, contact forms and checkout fields, where a missing label or a colour-only error stops someone outright.' },
        { lead: 'Footers.', text: 'Rows of small links for terms, privacy and social, the classic home of undersized tap targets.' },
        { lead: 'FAQs and pricing details.', text: 'Often set on tinted panels, where grey text that passes on white fails on the tint.' },
        { lead: 'Secondary calls to action.', text: 'Including the ones built from styled divs that a keyboard cannot reach.' },
      ],
    },
    {
      type: 'p',
      text: "WCAG is explicit about this. Its conformance requirements say conformance is for full web pages only and cannot be achieved if part of a page is excluded. An audit that stops at the fold cannot say anything about conformance, even in principle.",
    },

    { type: 'h2', text: 'What we found when we tested it' },
    {
      type: 'p',
      text: "Our own QA built a test landing page with 17 known problems planted down its length and ran it through the first-screen engine. It caught 9. Everything it missed sat lower on the page or inside a form: a field with no label, an icon button with no name, a 'click here' link, a call to action built from a div. After moving to the whole page, and adding a keyboard check for clickable divs, a rebuilt version of the same test page catches 14 of the 17.",
    },
    {
      type: 'tip',
      label: 'Our own site too:',
      text: "The same change surfaced three contrast failures on procurveux.com: grey text at 4.27:1 on a tinted panel, a white-on-red badge at 3.91:1 and pale text on a blue banner at 3.59:1. All three sat well below the first screen. They are fixed now.",
    },

    { type: 'h2', text: 'The hidden problem: scroll animations' },
    {
      type: 'p',
      text: "Moving to the whole page exposed a second blind spot. Many modern sites fade content in as it scrolls into view, often with CSS scroll-driven animations, where `animation-timeline: view()` ties an animation to the element's visibility in the scroll area. While the page sits at the top, everything below the fold is held at its first frame, often fully transparent.",
    },
    {
      type: 'p',
      text: "To an accessibility engine, transparent text is invisible text, so it gets skipped. On our own homepage, a contrast check at the top of the page found almost nothing to test below the hero. Visitors never see that state, because the content is fully drawn by the time they scroll to it. ProCurveUX now measures scroll-linked animations at their last frame, which is what visitors see. Timed animations are left alone, so the motion checks still work.",
    },

    { type: 'h2', text: 'What still belongs to the first screen' },
    {
      type: 'p',
      text: "Some checks are about the first impression by definition, so they stay on the first screen:",
    },
    {
      type: 'list',
      items: [
        { lead: 'A primary action without scrolling.', text: 'Whether someone ready to act has something to act on.' },
        { lead: 'Competing calls to action.', text: 'Whether two buttons fight for the same first glance.' },
        { lead: 'Visual hierarchy of the first screen.', text: 'Whether the headline carries the most weight where people land.' },
        { lead: 'Whether the first screen makes its case.', text: 'A clear headline, a supporting line and an action.' },
      ],
    },

    { type: 'h2', text: 'How findings further down are shown' },
    {
      type: 'p',
      text: "Each finding still comes with a picture. Problems on the first screen are cropped from the first-screen capture and pinned on the overview. Problems further down are cropped from a full-page capture taken at the same width, so the picture shows the element where it really sits. On very long pages, findings past the capture are still reported with their selector and measurement, just without a crop.",
    },

    { type: 'h2', text: 'Frequently asked questions' },
    {
      type: 'faq',
      items: [
        {
          q: 'Does above the fold still matter?',
          a: 'Yes. It gets more attention than any other screen, about 57% of viewing time in NN/g’s study. It just is not the whole page, and the rest still gets 43%.',
        },
        {
          q: 'How far down the page does ProCurveUX check?',
          a: 'Accessibility, forms, links and content are checked down to 16,000 pixels at desktop width, which covers all but the longest landing pages.',
        },
        {
          q: 'Will a full-page audit find more issues on my site?',
          a: 'Usually, yes, because it looks at more of the page. That means your score may drop the first time. It is a more honest number, not a worse page.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Scrolling and Attention',
      publisher: 'Nielsen Norman Group',
      note: 'Eyetracking data, 2010 and 2018',
      url: 'https://www.nngroup.com/articles/scrolling-and-attention/',
    },
    {
      title: 'Web Content Accessibility Guidelines (WCAG) 2.2',
      publisher: 'W3C',
      note: 'Conformance requirement: full pages',
      url: 'https://www.w3.org/TR/WCAG22/',
    },
    {
      title: 'animation-timeline',
      publisher: 'MDN Web Docs',
      note: 'Scroll and view progress timelines',
      url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline',
    },
  ],
  cta: {
    title: 'Audit the whole page, not just the hero',
    text: 'Run a free ProCurveUX audit. It checks your page from the header to the footer in a real browser and shows every finding where it sits.',
  },
};

export const motif: CoverBars = {
  title: 'Viewing time',
  chip: 'NN/g',
  rows: [
    { label: 'Screen 1', value: '57%', share: 100, strong: true },
    { label: 'Screen 2', value: '17%', share: 30 },
    { label: 'Below', value: '26%', share: 46 },
  ],
};
