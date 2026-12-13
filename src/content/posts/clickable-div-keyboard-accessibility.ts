import type { CoverBars, Post } from '../blog';

/*
 * WCAG 2.2 Understanding 2.1.1 Keyboard and 4.1.2 Name, Role, Value; MDN on
 * <button> and the ARIA button role (Enter and Space handling). Read 30 Nov
 * 2026. The ProCurveUX check is ACC-025 in src/lib/audit.
 */
export const post: Post = {
  slug: 'clickable-div-keyboard-accessibility',
  title: "Clickable divs: the buttons keyboard users can't press",
  seoTitle: "Clickable Div Accessibility: Buttons Keyboards Can't Reach",
  description:
    'A div with a click handler looks like a button, but Tab skips it. Why it fails WCAG 2.1.1, how to find these buttons and the fix.',
  date: '2026-12-13',
  category: 'Accessibility',
  tags: ['Keyboard', 'WCAG 2.2', 'Buttons'],
  author: 'muhammad-babar',
  cover: 'keyboard',
  body: [
    {
      type: 'answer',
      text: "A div or span with a click handler can look exactly like a button, but the keyboard can't reach it: Tab skips it, and Enter and Space do nothing. Anyone who doesn't use a mouse can't press it at all, which fails WCAG 2.2 success criterion 2.1.1 Keyboard, at Level A. The fix is to use a real button element for actions and a link with an href for destinations. If it has to stay a div, it needs tabindex 0, the button role and its own Enter and Space handling.",
    },
    {
      type: 'p',
      text: "This is one of the most damaging accessibility bugs, because it often sits on the most important control on the page. When the main call to action is a styled div, every keyboard user, switch user and many speech-control users hit a dead end exactly where you most want them to continue.",
    },

    { type: 'h2', text: 'Why it happens' },
    {
      type: 'list',
      items: [
        { lead: 'Styling convenience.', text: 'Buttons come with browser styles that people strip by switching to a div instead of resetting the CSS.' },
        { lead: 'Component libraries.', text: 'A "Card" or "Tile" component takes an onClick prop and renders a div, so the whole card becomes clickable by mouse only.' },
        { lead: 'Design hand-off.', text: 'A design tool has no idea what element a rectangle will become, so the developer guesses.' },
        { lead: 'It works for the person building it.', text: 'With a mouse, a clickable div behaves exactly like a button, so nobody notices until someone tabs through the page.' },
      ],
    },

    { type: 'h2', text: 'Who it shuts out' },
    {
      type: 'p',
      text: "Keyboard users move through a page with Tab, and only focusable elements receive focus: links, buttons, form fields and anything with `tabindex` of 0 or more. A plain div is not one of them. That shuts out more people than 'keyboard users' suggests:",
    },
    {
      type: 'list',
      items: [
        { lead: 'People with motor impairments', text: 'who use a keyboard, switch device or mouth stick.' },
        { lead: 'Screen reader users,', text: "who navigate by keyboard and hear a div announced as plain text, not as a button." },
        { lead: 'Speech-control users,', text: "who say 'click Start free trial' and need the control to be exposed as something clickable." },
        { lead: 'Power users', text: 'who tab through forms and press Enter out of habit.' },
      ],
    },

    { type: 'h2', text: 'What WCAG says' },
    {
      type: 'table',
      caption: 'The WCAG 2.2 success criteria a clickable div usually fails',
      head: ['Criterion', 'Level', 'Why a clickable div fails'],
      rows: [
        ['2.1.1 Keyboard', 'A', 'The function cannot be operated through a keyboard'],
        ['4.1.2 Name, Role, Value', 'A', 'Assistive technology is not told it is a button'],
        ['2.4.7 Focus Visible', 'AA', 'It never receives focus, so there is nothing to show'],
      ],
    },
    {
      type: 'p',
      text: "Level A is the minimum. A page with even one of these failures can't meet WCAG 2.2 at any level, which is why ProCurveUX marks this finding Critical.",
    },

    { type: 'h2', text: 'How to find them' },
    {
      type: 'list',
      ordered: true,
      items: [
        { lead: 'Tab through the page.', text: 'Put the mouse aside, press Tab from the top and watch the focus outline. Any control you can see but never land on is suspect.' },
        { lead: 'Press Enter and Space on each control.', text: 'A div given only tabindex takes focus but still does nothing until a key handler is added.' },
        { lead: 'Check the accessibility tree.', text: "In Chrome DevTools, the Accessibility pane shows each element's role. A 'button' that reports a generic role is a div in disguise." },
        { lead: 'Look for a pointer cursor on non-controls.', text: 'A hand cursor over something that is not a link or a button is the most common tell.' },
      ],
    },

    { type: 'h2', text: 'The fix' },
    { type: 'h3', text: 'Use the real element' },
    {
      type: 'p',
      text: "An action that happens on this page, like opening a dialog or submitting a form, is a `<button type=\"button\">`. Going somewhere else is an `<a href=\"…\">`. Both are focusable, both are announced correctly, and both respond to the keyboard with no extra code: MDN notes that a button activates with Enter and Space, and a link with Enter. Reset the styles with CSS, for example `all: unset; cursor: pointer;` plus your own focus style, rather than changing the element.",
    },
    { type: 'h3', text: 'If it has to stay a div' },
    {
      type: 'p',
      text: "Sometimes the markup is out of your hands. Then the div needs three things: `tabindex=\"0\"` so Tab reaches it, `role=\"button\"` so assistive technology announces it, and a key handler so Enter and Space activate it, which MDN says the ARIA button role requires you to add yourself. For example: `el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } })`. Add a visible focus style too, or keyboard users still can't see where they are.",
    },
    {
      type: 'tip',
      label: 'Clickable cards:',
      text: "For a whole card that should be clickable, put a real link on the card's heading and stretch its click area over the card with a positioned pseudo-element. The keyboard gets one clean tab stop with a meaningful name, and the mouse can still click anywhere.",
    },

    { type: 'h2', text: 'How ProCurveUX checks it' },
    {
      type: 'p',
      text: "The audit looks down the whole page for elements that answer a click but can't take keyboard focus. It skips real links, buttons and form controls, anything with `tabindex` of 0 or more, and wrappers that contain a real control. An element with an `onclick` attribute is proof of a handler, so it's reported as a Critical finding with its selector and a fix. A pointer cursor alone is a strong hint but not proof, so those go to the review list for a person to confirm. Read more about why the audit checks the whole page in [why a UX audit has to check the whole page](/blog/full-page-ux-audit-above-the-fold).",
    },

    { type: 'h2', text: 'Frequently asked questions' },
    {
      type: 'faq',
      items: [
        {
          q: 'Is a div with onclick accessible if I add tabindex="0"?',
          a: 'Not on its own. It can now take focus, but it still needs role="button" and a key handler so Enter and Space activate it. A real button element gives you all of that for free.',
        },
        {
          q: 'Should I use a button or a link?',
          a: 'Use a link when it takes the person somewhere, so it has a URL. Use a button when it does something on the current page.',
        },
        {
          q: 'Does this matter if most of my visitors use a mouse?',
          a: 'Yes. It fails WCAG 2.1.1 at Level A, the lowest level, and it stops some visitors from using the control at all. When it is your main call to action, that is lost conversions as well as an accessibility failure.',
        },
      ],
    },
  ],
  sources: [
    {
      title: 'Understanding Success Criterion 2.1.1: Keyboard',
      publisher: 'W3C Web Accessibility Initiative',
      note: 'WCAG 2.2, Level A',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html',
    },
    {
      title: 'Understanding Success Criterion 4.1.2: Name, Role, Value',
      publisher: 'W3C Web Accessibility Initiative',
      note: 'WCAG 2.2, Level A',
      url: 'https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html',
    },
    {
      title: '<button>: The Button element',
      publisher: 'MDN Web Docs',
      url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button',
    },
    {
      title: 'ARIA: button role',
      publisher: 'MDN Web Docs',
      note: 'Keyboard handling a custom button must add',
      url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/button_role',
    },
  ],
  cta: {
    title: 'Find the buttons your keyboard users can’t press',
    text: 'Run a free ProCurveUX audit. It finds clickable elements Tab never reaches, anywhere on the page, and tells you exactly which element to change.',
  },
};

export const motif: CoverBars = {
  title: 'Reached by Tab',
  chip: 'WCAG 2.1.1',
  rows: [
    { label: 'button', value: 'Yes', share: 100 },
    { label: 'a href', value: 'Yes', share: 100 },
    { label: 'div', value: 'No', share: 6, strong: true },
  ],
};
