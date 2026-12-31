import { ComparePage, type Comparison } from '@/components/site/ComparePage';
import { pageMetadata } from '@/lib/page-meta';
import { PLANS, priceOf } from '@/lib/plans';

export const metadata = pageMetadata({
  title: 'ProCurveUX vs Microsoft Clarity: UX audit vs session recordings | ProCurveUX',
  description: 'Microsoft Clarity shows what real visitors did on your site. ProCurveUX checks any page against UX, design and accessibility rules in a minute, with no script and no traffic. When to use each.',
  path: '/compare/clarity',
});

/**
 * `/compare/clarity`. Clarity facts were checked on Microsoft's own pages on
 * 31 Dec 2026 (clarity.microsoft.com and the Clarity setup and FAQ docs on
 * learn.microsoft.com): free with no paid plan, a tracking code in the page
 * head or a platform plugin, recordings, click and scroll maps, rage and dead
 * clicks, quick backs, JavaScript errors, AI summaries, data after a few hours,
 * consent needed in the EEA, UK and Switzerland, content masked by default.
 * The FAQ's daily session cap contradicts its own "no traffic limits", so the
 * page does not mention either.
 */
const cheapest = priceOf([...PLANS].sort((a, b) => a.amount - b.amount)[0]);

const CLARITY: Comparison = {
  rival: 'Microsoft Clarity',
  path: '/compare/clarity',
  accent: 'what visitors did, and why.',
  intro: 'Clarity records what real visitors do on your site once its script is installed. ProCurveUX checks a page against UX, design and accessibility rules in about a minute, before anyone visits. One shows symptoms, the other names causes.',
  useRival: 'Your site has steady traffic and you want to watch real sessions, see where people click and scroll, and spot rage clicks or errors.',
  useUs: 'You want answers today, on a new page, a page with little traffic, or a site you do not own, such as a client’s, a prospect’s or a competitor’s.',
  rows: [
    { topic: 'The question it answers', rival: 'What did visitors do on my site?', us: 'What on this page gets in the way of visitors, and how do I fix it?' },
    { topic: 'Made by', rival: 'Microsoft. Free, with no paid plan.', us: `ProCurveUX. Your first audit is free, then plans start at ${cheapest} a month.` },
    { topic: 'Setup', rival: 'Add a tracking code to your site, or a plugin for platforms such as WordPress, Shopify or Wix.', us: 'Nothing to install. Paste a URL.' },
    { topic: 'When you see results', rival: 'After visitors arrive. Microsoft says data takes a few hours to show.', us: 'In about a minute, with no traffic needed.' },
    { topic: 'Which sites', rival: 'Only sites where you can add the code.', us: 'Any public page, including clients, prospects and competitors.' },
    { topic: 'What you get', rival: 'Session recordings, click and scroll heatmaps, and dashboards of visitor behaviour.', us: 'One UX score from 0 to 100 and a ranked list of findings across 10 areas, from usability to conversion.' },
    { topic: 'Problems it flags', rival: 'Symptoms in behaviour: rage clicks, dead clicks, excessive scrolling, quick backs and JavaScript errors.', us: 'Causes in the page: a main button below the first screen, low contrast, form fields without labels, unclear navigation, layout shift and more.' },
    { topic: 'Fixes', rival: 'Up to you to work out from the recordings.', us: 'Each finding names the element, the rule behind it and the fix, ranked by impact on your goal.' },
    { topic: 'Privacy', rival: 'Records real visitors. Microsoft requires consent for visitors in the EEA, UK and Switzerland, and masks sensitive content by default.', us: 'No visitor data at all. It loads the page the way a visitor would, on its own.' },
  ],
  rivalBetter: {
    title: 'Keep Clarity for these',
    cards: [
      { title: 'Seeing real behaviour', body: 'Nothing beats watching real people use your site. Recordings show the hesitation, the back-and-forth and the moment someone gives up.' },
      { title: 'Finding where it happens', body: 'Heatmaps and rage-click reports point to the pages and elements where visitors struggle most, across thousands of sessions.' },
      { title: 'Catching bugs in the wild', body: 'Clarity shows JavaScript errors on the devices and browsers your visitors actually use, which a one-off check cannot.' },
    ],
  },
  weAdd: {
    title: 'What recordings cannot tell you',
    cards: [
      { title: 'Why visitors struggle', body: 'A recording shows visitors scrolling past your signup button. ProCurveUX tells you it sits below the first screen and its text is too faint to stand out, which rules that breaks and what to change.' },
      { title: 'Answers before you have traffic', body: 'A new page, a redesign in staging on a public URL, or a landing page before launch: there are no visitors to record yet, but there is a page to check.' },
      { title: 'Sites you do not control', body: 'Audit a prospect’s site before a pitch, or a competitor’s to see where yours can do better. Clarity needs its code on the site.' },
    ],
  },
  faqs: [
    { q: 'Is Microsoft Clarity enough on its own?', a: 'It is excellent for seeing what visitors do. It leaves you to work out why, and it needs traffic first. A UX audit names the cause and the fix, and works on day one.' },
    { q: 'Does ProCurveUX need a script on my site?', a: 'No. ProCurveUX loads the page in a real browser at desktop and mobile sizes and checks it there. Nothing is added to your site and no visitor is tracked.' },
    { q: 'Can I use both?', a: 'Yes, and they work well together. Run ProCurveUX to fix the known problems first, then use Clarity to watch how real visitors respond and what is still in their way.' },
    { q: 'Which is better for a client pitch?', a: 'ProCurveUX. You cannot install Clarity on a prospect’s site, but you can audit their public pages in a minute and bring a report with their own issues to the first call.' },
  ],
  box: { title: 'No traffic yet? Check the page anyway.', text: 'Paste a URL. In about a minute you get a UX score and a ranked list of fixes, with no script and no visitors needed.' },
};

export default function CompareClarityPage() {
  return <ComparePage c={CLARITY} />;
}
