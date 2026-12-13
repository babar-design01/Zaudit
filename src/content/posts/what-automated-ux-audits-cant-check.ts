import type { CoverBars, Post } from '../blog';

/*
 * The 18 criteria marked `manual` in src/lib/audit/catalog/pillars.ts, with
 * their reviewer tasks. axe-core's 57% figure from its README; W3C evaluation
 * guidance from WAI. All read 30 Nov 2026.
 */
export const post: Post = {
  slug: 'what-automated-ux-audits-cant-check',
  title: "What an automated UX audit can't check, and who should",
  seoTitle: "What Automated UX and Accessibility Audits Can't Check",
  description:
    "Software measures contrast, labels and target sizes. It can't tell whether a flow makes sense or a price is clear. Here are the checks a person should make.",
  date: '2026-12-13',
  category: 'UX audits',
  tags: ['UX audit', 'Manual review', 'Accessibility'],
  author: 'muhammad-babar',
  cover: 'manual',
  body: [
    {
      type: 'answer',
      text: "An automated audit can measure what is on the page: contrast, labels, target sizes, headings, load speed and whether a button can be reached by keyboard. It can't use the product the way a customer does. Whether success is confirmed, whether costs appear before checkout, whether labels use the customer's words and whether a flow pressures people all need a person. In ProCurveUX that's 18 of 101 criteria, and the report lists each one as a task.",
    },
    {
      type: 'p',
      text: "Automated tools are honest about this when you read their documentation. axe-core, the accessibility engine most audit tools build on, says it finds on average 57% of WCAG issues automatically. The W3C's own evaluation guidance pairs automated tools with manual checks for the same reason. The danger is a report that counts what it could check and stays quiet about the rest, so a reader takes the score as the whole story.",
    },

    { type: 'h2', text: 'Three ways a criterion gets judged' },
    {
      type: 'table',
      caption: 'The 101 ProCurveUX criteria by how they are judged',
      head: ['Method', 'Criteria', 'What it means'],
      rows: [
        ['Measured', '74', 'Decided by a measurement in the browser, such as a contrast ratio or a target size'],
        ['Measured, then judged', '9', 'A measurement finds a candidate, and the AI review must confirm it before it counts'],
        ['Needs a person', '18', 'Someone has to use the product; one page load cannot settle it'],
      ],
    },
    {
      type: 'p',
      text: "The 18 are not gaps waiting for code. Most of them involve doing something on purpose, like submitting a form with mistakes in it or completing a purchase, which no audit should do to a live site on its own.",
    },

    { type: 'h2', text: 'The checks that need a person' },
    { type: 'h3', text: 'Usability and task flow' },
    {
      type: 'list',
      items: [
        { lead: 'Destructive actions are confirmed or reversible.', text: 'In a test account, press each delete or cancel control and note whether it confirms, offers undo, or just does it.' },
        { lead: 'Actions acknowledge the click.', text: 'Submit each form and press each slow control, and note whether anything changes within 400ms.' },
        { lead: 'Entered data survives a step back.', text: 'Fill in a flow halfway, go back a step and refresh, and note which values survive.' },
        { lead: 'One task is built one way.', text: 'Pick a task that appears on several screens and compare how each screen does it.' },
      ],
    },
    { type: 'h3', text: 'Navigation and wording' },
    {
      type: 'list',
      items: [
        { lead: 'Labels match the words people use.', text: 'Compare navigation labels with the words customers use in support tickets, search logs or interviews.' },
        { lead: 'Core tasks are within three steps.', text: "Count the clicks from the entry page to the product's main task, by the route a new visitor would find." },
        { lead: 'Terminology is consistent.', text: 'List the nouns and verbs used for each object across the main screens and mark where they disagree.' },
        { lead: 'Reading level fits the audience.', text: 'Read the main screens aloud and mark terms a new customer would not know.' },
        { lead: 'Tone is consistent.', text: 'Collect the copy from the main screens and compare the voice.' },
      ],
    },
    { type: 'h3', text: 'System states' },
    {
      type: 'list',
      items: [
        { lead: 'Long forms summarise their errors.', text: 'Submit a long form with errors and note where focus lands and whether a summary appears.' },
        { lead: 'Loading states are designed.', text: 'Load the main views on a throttled connection and note what each one shows while waiting.' },
        { lead: 'Success is confirmed.', text: 'Complete each main action and note what the product says afterwards.' },
        { lead: 'Restricted states are designed.', text: 'Open restricted areas with a lower-privilege account and note what is shown.' },
      ],
    },
    { type: 'h3', text: 'Trust, money and speed' },
    {
      type: 'list',
      items: [
        { lead: 'No dark patterns.', text: 'Walk the sign-up, purchase and cancellation flows and note anything that pressures or misleads.' },
        { lead: 'Permissions are asked at the moment of intent.', text: 'Note when each permission prompt appears and what the person was doing at the time.' },
        { lead: 'Costs are stated before commitment.', text: 'Take one order to the final step and note where each cost first appears.' },
        { lead: 'Pricing is clear.', text: 'Try to find the price of the main plan as a first-time visitor and note how far you get.' },
        { lead: 'Interaction responds within 200ms.', text: "Read INP from field data, such as the Chrome UX Report or your own analytics. A single lab visit can't establish it." },
      ],
    },
    {
      type: 'tip',
      label: 'Where to start:',
      text: 'Most of these take a few minutes each once a test account is ready. Do the money and trust checks first: they are the ones most likely to cost you customers.',
    },

    { type: 'h2', text: 'How the report shows them' },
    {
      type: 'p',
      text: "The cover of every ProCurveUX report shows three numbers side by side: things checked, issues found and checks that need a person. The third links to a section listing each check, what to do and why it matters. None of them count towards the score, as a pass or a fail. They stay visible so nobody reads the measured part as complete coverage. How the measured part becomes a score is explained in [how a UX audit score is calculated](/blog/how-ux-audit-score-is-calculated).",
    },

    { type: 'h2', text: 'What software is better at than people' },
    {
      type: 'p',
      text: "The split works the other way too. People are poor at measuring a contrast ratio by eye, noticing a 20px tap target on a 1440px screen, or tabbing through 200 links to find the one that can't take focus. Those are exactly the checks to leave to software, which frees the person for the judgement calls above. A good audit uses both and is clear about which did what.",
    },

    { type: 'h2', text: 'Frequently asked questions' },
    {
      type: 'faq',
      items: [
        {
          q: 'How much of WCAG can automated testing cover?',
          a: 'axe-core says it finds on average 57% of WCAG issues automatically. The rest, such as whether alt text is accurate or whether a process makes sense, needs a person.',
        },
        {
          q: 'Why not use an AI to do the manual checks?',
          a: 'An AI can read the page and flag judgement calls, and ProCurveUX does this in its expert review. But checks like completing a purchase or deleting data should not be run against a live site by a tool on its own.',
        },
        {
          q: 'Do the manual checks affect my score?',
          a: 'No. They are never counted as passed or failed. They are listed so you can do them, and so the score is not mistaken for complete coverage.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'axe-core',
      publisher: 'Deque Systems (GitHub)',
      note: '"On average 57% of WCAG issues automatically"',
      url: 'https://github.com/dequelabs/axe-core',
    },
    {
      title: 'Evaluating Web Accessibility Overview',
      publisher: 'W3C Web Accessibility Initiative',
      url: 'https://www.w3.org/WAI/test-evaluate/',
    },
    {
      title: 'Website Accessibility Conformance Evaluation Methodology (WCAG-EM)',
      publisher: 'W3C',
      url: 'https://www.w3.org/TR/WCAG-EM/',
    },
  ],
  cta: {
    title: 'Let software measure, and keep the judgement for you',
    text: 'A free ProCurveUX audit measures what can be measured and hands you a short list of what only a person can check.',
  },
};

export const motif: CoverBars = {
  title: 'Criteria by method',
  chip: '101 total',
  rows: [
    { label: 'Measured', value: '74', share: 100 },
    { label: 'Judged', value: '9', share: 12 },
    { label: 'A person', value: '18', share: 24, strong: true },
  ],
};
