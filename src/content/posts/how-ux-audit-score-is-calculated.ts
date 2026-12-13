import type { CoverBars, Post } from '../blog';

/*
 * How the ProCurveUX score works, from the engine itself (src/lib/audit:
 * framework.ts, score.ts, evaluate.ts). Severity scale from NN/g, read
 * 30 Nov 2026. Counts: 101 criteria, 93 checks, 8 pillars in the score.
 */
export const post: Post = {
  slug: 'how-ux-audit-score-is-calculated',
  title: 'How a UX audit score is calculated, step by step',
  seoTitle: 'How a UX Audit Score Is Calculated: Pass Rates and Bands',
  description:
    'A UX audit score should measure the page, not the tool. How ProCurveUX turns 101 criteria into pillar pass rates, one overall score and a band.',
  date: '2026-12-13',
  category: 'UX audits',
  tags: ['UX audit', 'Scoring', 'Methodology'],
  author: 'muhammad-babar',
  cover: 'scoring',
  body: [
    {
      type: 'answer',
      text: "A ProCurveUX score is the average of eight design pillar scores, each weighted the same. A pillar's score is the share of its judged criteria that passed, with a partial pass counting half. Criteria that don't apply to the page, or that software can't measure, are left out of the sum rather than counted as passes. The goal you pick and the expert review never change the number, so a page scores the same whichever goal you choose.",
    },
    {
      type: 'p',
      text: "A score is only useful if you know what moves it. If it rises because a dropdown changed, or because the tool quietly skipped half the checks, it tells you nothing about the page. This post walks through exactly how the ProCurveUX score is built, from a single measurement up to the number on the cover of your report, and what it deliberately leaves out.",
    },

    { type: 'h2', text: 'Four layers: pillars, criteria, checks and evidence' },
    {
      type: 'p',
      text: "The audit is organised in four layers, and each one feeds the one above it. Evidence is what the browser saw. Checks turn evidence into measurements. Criteria are pass-or-fail statements that rest on one or more checks. Pillars group criteria into the areas a reviewer would judge.",
    },
    {
      type: 'table',
      caption: 'The 11 pillars. The first eight make up the score; the last three are reported beside it.',
      head: ['Pillar', 'Criteria', 'Based on', 'In the score'],
      rows: [
        ['Accessibility', '20', 'WCAG 2.2 AA', 'Yes'],
        ['Visual hierarchy & layout', '15', 'Gestalt principles, type-scale practice', 'Yes'],
        ['Usability & task flow', '12', "Nielsen's 10 heuristics, ISO 9241-11", 'Yes'],
        ['Consistency & design system', '10', 'Design tokens and components', 'Yes'],
        ['Information architecture & navigation', '9', 'Tree-test practice, platform navigation guidance', 'Yes'],
        ['System states & feedback', '9', 'Nielsen heuristic 1, error prevention', 'Yes'],
        ['Content & microcopy', '8', 'Plain language, UX writing', 'Yes'],
        ['Perceived performance', '4', 'Core Web Vitals', 'Yes'],
        ['Trust, security & privacy', '5', 'Consent practice, dark-pattern research', 'Beside it'],
        ['Conversion & business effectiveness', '5', 'Landing-page practice', 'Beside it'],
        ['Technical quality & findability', '4', 'Lighthouse, search and social metadata', 'Beside it'],
      ],
    },
    {
      type: 'p',
      text: "In all there are 101 criteria resting on 93 measured checks. Trust, conversion and technical quality are measured on every audit, but they stay out of the score because they depend on what the product is. A documentation page has no conversion funnel, and it shouldn't lose points for that.",
    },

    { type: 'h2', text: 'From a measurement to a verdict' },
    {
      type: 'p',
      text: "Every criterion ends the audit with one of five verdicts. Only three of them count towards the score.",
    },
    {
      type: 'table',
      caption: 'How each verdict counts in a pillar score',
      head: ['Verdict', 'When', 'Counts as'],
      rows: [
        ['Pass', 'Measured, and nothing failed', '1'],
        ['Partial', 'Some places pass and some fail, and the worst failure is low or medium severity', '0.5'],
        ['Fail', 'A confirmed failure', '0'],
        ['Not applicable', "The criterion doesn't apply to this page, such as form rules on a page with no form", 'Left out'],
        ['Not assessed', 'Nothing could be measured, or the criterion needs a person', 'Left out'],
      ],
    },
    {
      type: 'p',
      text: "Before a failure becomes a verdict it has to survive a set of evidence rules. A finding with any required evidence missing is thrown away, not downgraded. Two checks describing the same fault on the same element keep only the more severe one. And a finding below its check's confidence floor, 0.75 by default, goes to a review list instead of the score.",
    },
    {
      type: 'tip',
      label: 'Why it matters:',
      text: "Leaving unmeasured criteria out is the most important rule in the whole system. A tool that counts 'could not check' as 'passed' produces high scores on exactly the pages it understood least.",
    },

    { type: 'h2', text: 'The pillar score' },
    {
      type: 'p',
      text: "A pillar's score is its pass rate: passes plus half the partials, divided by the number of criteria that were actually judged, times 100.",
    },
    {
      type: 'p',
      lead: 'Example.',
      text: "Accessibility has 20 criteria. On one page, 4 don't apply and 2 can't be measured, which leaves 14 judged. Of those, 10 pass, 2 are partial and 2 fail. The pillar scores (10 + 1) ÷ 14 × 100 = 79.",
    },

    { type: 'h2', text: 'The overall score' },
    {
      type: 'p',
      text: "The overall score is the plain average of the eight design pillars that could be scored. Every pillar counts the same. If a pillar had nothing to judge on the page, it's left out of the average instead of counting as zero or 100.",
    },
    {
      type: 'p',
      text: "Equal weights are a deliberate choice. We tried weighting pillars by the goal you picked, and the same unchanged page came back with three different scores. A score that moves when nothing on the page moved can't be compared between audits, so goals now only change the order of fixes. There's more on that in [why your audit goal changes the fix order, not the score](/blog/ux-audit-goals-and-the-score).",
    },
    {
      type: 'table',
      caption: 'Score bands',
      head: ['Score', 'Band', 'What it usually means'],
      rows: [
        ['90 to 100', 'Excellent', 'Few measurable problems, and none that block a task'],
        ['70 to 89', 'Good', 'Works well, with a handful of things worth fixing'],
        ['50 to 69', 'Fair', 'Works, but some things get in visitors’ way'],
        ['Below 50', 'Poor', 'Several problems stop or slow people down'],
      ],
    },

    { type: 'h2', text: 'When there is no score' },
    {
      type: 'p',
      text: "A pass rate over a handful of criteria is a score of whatever happened to be measurable, not of the page. If fewer than a quarter of the criteria in scope could be judged, or fewer than ten, the report says so and shows no number. This usually happens when a site blocks automated browsers or the page fails to load.",
    },

    { type: 'h2', text: 'What the score leaves out on purpose' },
    {
      type: 'list',
      items: [
        { lead: 'Checks that need a person.', text: "18 criteria, such as whether success messages appear or whether costs are stated before checkout, can't be judged from one page load. They're listed in the report as tasks, never counted either way. See [what an automated UX audit can't check](/blog/what-automated-ux-audits-cant-check)." },
        { lead: 'The expert review.', text: "An AI pass reads the page the way an auditor would and flags judgement calls, such as two calls to action competing. Its findings are labelled and shown beside the score, because a judgement should not move a measurement." },
        { lead: 'Your goal.', text: 'It reorders the fixes. It never changes which checks run or what the page scores.' },
      ],
    },

    { type: 'h2', text: 'Severity is separate from the score' },
    {
      type: 'p',
      text: "Every failure also carries a severity on Nielsen's 0 to 4 scale, which NN/g bases on how often a problem occurs, how hard it is to overcome and whether it keeps getting in the way. Severity decides the order of your fix list, not the score: a single critical failure and a single minor one each fail their criterion once.",
    },
    {
      type: 'p',
      text: "One rule sits on top of the scale. A finding that fails a WCAG Level A or AA success criterion is never labelled Cosmetic, because people triage by the label, and Cosmetic is the first thing dropped from a sprint. The fix list then ranks each confirmed finding by severity × the number of places it appears (capped at ten) × how much your goal cares about its pillar.",
    },

    { type: 'h2', text: 'Frequently asked questions' },
    {
      type: 'faq',
      items: [
        {
          q: 'Why did my score change between two audits?',
          a: 'Because something on the page changed, or because a check that could not run the first time ran the second time. Load speed is also measured live, so a slow moment can add a speed finding to one run. The goal you pick does not change the score.',
        },
        {
          q: 'Does a critical issue lower the score more than a minor one?',
          a: 'Each failing criterion counts once in its pillar, whatever its severity. Severity decides what you should fix first. A partial pass only happens when the worst failure is low or medium severity.',
        },
        {
          q: 'Why are trust and conversion outside the score?',
          a: 'They depend on what the page is for. They are measured and reported on every audit, but leaving them out keeps scores comparable across different kinds of pages.',
        },
        {
          q: 'Is a score of 100 the same as being WCAG compliant?',
          a: 'No. Automated checks cover part of WCAG, and conformance applies to full pages and complete processes. Use the score to track progress, and a manual review to confirm conformance.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Severity Ratings for Usability Problems',
      publisher: 'Nielsen Norman Group (Jakob Nielsen)',
      note: 'Frequency, impact and persistence; the 0 to 4 scale',
      url: 'https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/',
    },
    {
      title: '10 Usability Heuristics for User Interface Design',
      publisher: 'Nielsen Norman Group (Jakob Nielsen)',
      url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    },
    {
      title: 'Web Content Accessibility Guidelines (WCAG) 2.2',
      publisher: 'W3C',
      note: 'Conformance requirements, including full pages',
      url: 'https://www.w3.org/TR/WCAG22/',
    },
  ],
  cta: {
    title: 'See every number behind your score',
    text: 'Run a free ProCurveUX audit. The report shows what was checked, what passed, what needs a person and why each fix is ranked where it is.',
  },
};

export const motif: CoverBars = {
  title: 'Score bands',
  chip: 'out of 100',
  rows: [
    { label: 'Excellent', value: '90+', share: 100 },
    { label: 'Good', value: '70+', share: 78, strong: true },
    { label: 'Fair', value: '50+', share: 56 },
  ],
};
