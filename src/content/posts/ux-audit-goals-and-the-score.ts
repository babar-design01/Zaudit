import type { CoverBars, Post } from '../blog';

/*
 * How goals work in the ProCurveUX engine (framework.ts rankWeights, score.ts,
 * engine.ts finding order), after the change of Nov 2026. The 76 / 73 / 78
 * figures are from our own QA log of 11 Nov 2026, run before the change.
 */
export const post: Post = {
  slug: 'ux-audit-goals-and-the-score',
  title: 'Why your audit goal changes the fix order, not the score',
  seoTitle: 'UX Audit Goals: Why They Change Priorities, Not the Score',
  description:
    'Picking a goal like conversion or accessibility should reorder what you fix first. It should never move the score, or two audits cannot be compared.',
  date: '2026-12-13',
  category: 'UX audits',
  tags: ['UX audit', 'Prioritisation', 'Methodology'],
  author: 'muhammad-babar',
  cover: 'goals',
  body: [
    {
      type: 'answer',
      text: "In ProCurveUX, the goal you pick changes which fixes come first, never the score. Every check runs on every audit, and the score is always the same equal-weight average of the eight design pillars. A goal doubles the weight of the areas it cares about in the fix list, so 'Make it accessible' puts accessibility fixes at the top and 'Improve conversion' puts usability and content there.",
    },
    {
      type: 'p',
      text: "Goals exist because the same page can need different things. A team preparing for an accessibility review and a team chasing sign-ups shouldn't get the same first five fixes. But we learned the hard way that a goal must never touch the number on the cover of the report.",
    },

    { type: 'h2', text: 'What went wrong when goals changed the score' },
    {
      type: 'p',
      text: "Our first version used the goal two ways. It weighted the pillars in the score, and it switched optional pillars on and off. In our own QA testing, one unchanged page came back with scores of 76, 73 and 78 under three different goals, minutes apart. One run did 37 checks and another did 43, and two real findings only appeared under one of the goals.",
    },
    {
      type: 'p',
      text: "That broke three promises at once:",
    },
    {
      type: 'list',
      items: [
        { lead: 'The scan was not complete.', text: "The dialog said 'Every check runs either way', but some goals switched checks off, so anyone using the default never saw two findings that were on the page." },
        { lead: 'Audits could not be compared.', text: 'A score of 78 last month and 73 this month might mean the page got worse, or that someone picked a different goal.' },
        { lead: 'The score could be gamed.', text: 'Anyone could lift their number by changing a dropdown, which makes it worthless as a measure.' },
      ],
    },

    { type: 'h2', text: 'What a goal does now' },
    {
      type: 'p',
      text: "Every audit runs all 93 checks and judges all 101 criteria, whatever goal you pick. The goal only feeds the ranking of the fix list. Each confirmed finding gets a rank of severity × the number of places it appears (capped at ten) × its pillar's weight, and a pillar the goal leans on weighs 2 instead of 1.",
    },
    {
      type: 'table',
      caption: 'What each goal puts first in the fix list',
      head: ['Goal', 'Fixes that come first', 'Also leaned on'],
      rows: [
        ['General health check', 'By severity alone', 'Nothing: every area weighs the same'],
        ['Make it accessible', 'Accessibility, content, system states', '—'],
        ['Improve conversion', 'Usability, content, visual hierarchy, performance', 'Conversion'],
        ['Redesign or modernise', 'Visual hierarchy, consistency, content', '—'],
        ['Reduce support tickets', 'Usability, navigation, system states, content', '—'],
        ['Pre-launch QA', 'System states, consistency, accessibility, performance', 'Trust, technical quality'],
      ],
    },
    {
      type: 'p',
      text: "You can pick several goals. Together they lean on every area any of them leans on. The health check means equal weight everywhere, so it only applies on its own.",
    },
    {
      type: 'tip',
      label: 'In practice:',
      text: "A critical accessibility failure still outranks a minor conversion issue under 'Improve conversion'. The goal decides the order among problems of similar weight; it doesn't hide the serious ones.",
    },

    { type: 'h2', text: 'What stays the same whatever the goal' },
    {
      type: 'list',
      items: [
        { lead: 'The checks.', text: 'All of them, every time, down the whole page.' },
        { lead: 'The findings.', text: 'The goal never adds or hides an issue. Load speed is measured live, so a speed finding can come and go between runs, but not because of the goal.' },
        { lead: 'The score.', text: 'The average of the eight design pillars, each weighted equally. How it is built is explained in [how a UX audit score is calculated](/blog/how-ux-audit-score-is-calculated).' },
        { lead: 'Trust, conversion and technical quality.', text: "These are measured and reported on every audit. They sit beside the score rather than in it, because they depend on what the page is for." },
      ],
    },

    { type: 'h2', text: 'How to use goals well' },
    {
      type: 'list',
      ordered: true,
      items: [
        { lead: 'Pick the goal for this sprint, not for the product.', text: 'If you are fixing a checkout this month, pick conversion this month.' },
        { lead: 'Compare scores freely.', text: 'An audit last month under one goal and this month under another can be compared directly, because the score ignores the goal.' },
        { lead: 'Read past the top five.', text: 'The goal only moves things up and down the list. Everything the audit found is still there.' },
      ],
    },

    { type: 'h2', text: 'Frequently asked questions' },
    {
      type: 'faq',
      items: [
        {
          q: 'Does choosing a goal make the audit faster?',
          a: 'No. Every check runs on every audit, so the time is the same. The goal only changes the order of the fix list.',
        },
        {
          q: 'Why did my older reports show different scores for different goals?',
          a: 'Older reports weighted the score by goal. Reports made since this change do not, so their scores can be compared with each other whatever goal was chosen.',
        },
        {
          q: 'Can a goal hide a critical problem?',
          a: 'No. Severity is part of every rank, and the goal at most doubles a pillar’s weight. Every confirmed finding is listed in the report whatever its rank.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Severity Ratings for Usability Problems',
      publisher: 'Nielsen Norman Group (Jakob Nielsen)',
      note: 'Why frequency and impact both decide what to fix first',
      url: 'https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/',
    },
    {
      title: '10 Usability Heuristics for User Interface Design',
      publisher: 'Nielsen Norman Group (Jakob Nielsen)',
      url: 'https://www.nngroup.com/articles/ten-usability-heuristics/',
    },
  ],
  cta: {
    title: 'Get a fix list ordered for your goal',
    text: 'Pick what this audit is for and ProCurveUX ranks the fixes to match, with a score you can compare against every future audit.',
  },
};

export const motif: CoverBars = {
  title: 'Same page, 3 goals',
  chip: 'one score',
  rows: [
    { label: 'Health', value: '78', share: 78 },
    { label: 'Access', value: '78', share: 78, strong: true },
    { label: 'Convert', value: '78', share: 78 },
  ],
};
