import { ComparePage, type Comparison } from '@/components/site/ComparePage';
import { pageMetadata } from '@/lib/page-meta';
import { PLANS, priceOf } from '@/lib/plans';

export const metadata = pageMetadata({
  title: 'ProCurveUX vs Lighthouse: speed scores vs a UX audit | ProCurveUX',
  description: 'Lighthouse measures how fast and technically sound a page is. ProCurveUX checks whether visitors can use it and reach its goal. What each one covers, and when to use both.',
  path: '/compare/lighthouse',
});

/**
 * `/compare/lighthouse`. People who already know Lighthouse ask how ProCurveUX
 * differs; the help centre answers in one line, and this page answers properly.
 *
 * Facts about ProCurveUX come from the engine (both tools run axe-core; the
 * engine does not run Lighthouse, its optional technical checks follow the same
 * guidance; ACC rules check visible focus and 3:1 control boundaries) and from
 * `src/lib/plans.ts` for the price.
 */
const cheapest = priceOf([...PLANS].sort((a, b) => a.amount - b.amount)[0]);

const LIGHTHOUSE: Comparison = {
  rival: 'Lighthouse',
  path: '/compare/lighthouse',
  accent: 'two different questions.',
  intro: 'Lighthouse tells you how fast and technically sound a page is. ProCurveUX tells you whether visitors can use it and reach its goal. Most teams need both answers.',
  useRival: 'You want to make a page load faster, check SEO basics, or stop a release that makes performance worse.',
  useUs: 'The page is fast enough but visitors still leave, and you want to know what in the design, content or flow is stopping them.',
  rows: [
    { topic: 'The question it answers', rival: 'How fast, accessible and technically sound is this page?', us: 'Can visitors use this page and do what it is for?' },
    { topic: 'Made by', rival: 'Google. Free and open source.', us: `ProCurveUX. Your first audit is free, then plans start at ${cheapest} a month.` },
    { topic: 'What you get', rival: 'Four scores: Performance, Accessibility, Best Practices and SEO.', us: 'One UX score from 0 to 100, built from 10 areas such as usability, navigation, visual hierarchy, content and conversion.' },
    { topic: 'Speed', rival: 'Detailed lab metrics: Largest Contentful Paint, Total Blocking Time, layout shift, plus what slows the page down.', us: 'What a visitor feels: whether the first screen arrives quickly, holds still and answers a press.' },
    { topic: 'Accessibility', rival: 'Automated rules from axe-core.', us: 'The same axe-core rules, plus checks measured in the rendered page, such as whether keyboard focus is visible and whether buttons stand out from their background.' },
    { topic: 'Design and usability', rival: 'Not covered.', us: 'Visual hierarchy, call-to-action prominence, navigation, form feedback, clear copy and UX laws.' },
    { topic: 'Conversion', rival: 'Not covered.', us: 'Fixes are ranked by the goal you pick for the page, such as signups, sales or enquiries.' },
    { topic: 'Each finding shows', rival: 'The failing audit and the elements involved.', us: 'The element on a screenshot, what was measured, the rule behind it and the fix.' },
    { topic: 'Where it runs', rival: 'Chrome DevTools, PageSpeed Insights or the command line.', us: 'In your browser at procurveux.com. Paste a URL; nothing to install.' },
    { topic: 'Sharing', rival: 'HTML or JSON report.', us: 'A report link and a PDF you can send to a team or client.' },
  ],
  rivalBetter: {
    title: 'Keep Lighthouse for these',
    cards: [
      { title: 'Finding why a page is slow', body: 'Lighthouse breaks loading down into metrics and names the scripts, images and fonts that hold it up. ProCurveUX tells you a page feels slow; Lighthouse tells you what to change in the code.' },
      { title: 'SEO and best-practice basics', body: 'Crawlable links, meta descriptions, valid structured data, HTTPS and console errors. Lighthouse covers them in more depth.' },
      { title: 'Checks in your build pipeline', body: 'Lighthouse CI can fail a build when a score drops. ProCurveUX is a report for people, not a test step.' },
    ],
  },
  weAdd: {
    title: 'What a speed score cannot see',
    cards: [
      { title: 'Whether the page works for people', body: 'A page can score 100 in Lighthouse and still bury its main button, use a menu nobody understands or hide the price until the last step. Those are the problems ProCurveUX looks for.' },
      { title: 'Fixes in the order that matters', body: 'Tell it what the page is for and the findings are ranked by how much each one gets in the way of that goal, and how much work it is to fix.' },
      { title: 'Findings anyone can act on', body: 'Each issue is marked on a screenshot with the rule and the fix in plain language, so a founder, designer or client can follow it without reading code.' },
    ],
  },
  faqs: [
    { q: 'Is a high Lighthouse score enough?', a: 'It means the page is fast and technically sound, which matters. It does not tell you whether visitors understand the page, find the main action or finish a form. Use Lighthouse for the first question and a UX audit for the second.' },
    { q: 'Does a Lighthouse accessibility score of 100 mean my site is accessible?', a: 'No. Automated tools, Lighthouse and ProCurveUX included, catch part of the WCAG guidelines. Keyboard use, screen reader flow and clear wording still need a person to check.' },
    { q: 'Does ProCurveUX run Lighthouse?', a: 'No. ProCurveUX loads the page in a real browser and runs its own checks. Its optional technical checks for secure serving, metadata and broken links follow the same guidance Lighthouse uses.' },
    { q: 'Should I use both?', a: 'Yes, if you can. Run Lighthouse when you work on speed and SEO. Run ProCurveUX when you want to know what is stopping visitors from signing up, buying or getting in touch.' },
  ],
  box: { title: 'Already ran Lighthouse? Now check the experience.', text: 'Paste a URL. In about a minute you get a UX score and a ranked list of fixes, each with the element, the rule and what to change.' },
};

export default function CompareLighthousePage() {
  return <ComparePage c={LIGHTHOUSE} />;
}
