/**
 * Tells a robot's contact message from a person's, without asking the person to
 * do anything. Works alongside the Turnstile check when that is switched on, and
 * on its own when it is not.
 *
 * Two signs settle it alone: the hidden field was filled in (people never see
 * it), or the form was sent faster than anyone can type. The rest are hints that
 * only count together, so one odd detail never loses a real enquiry: a message
 * that is only a number, a name of random letters, a Gmail address broken up with
 * dots, the example.com address bots copy from the placeholder.
 */

export const TRAP_FIELD = 'leave_this_empty';
/** Faster than this, nobody has read the form, let alone filled it in. */
export const MIN_FILL_MS = 3_000;

export type SpamInput = {
  trap?: unknown;
  /** Milliseconds between the form appearing and being sent, measured in the browser. */
  elapsed?: unknown;
  name: string;
  email: string;
  website: string;
  message: string;
};

/** A name like "JMbfrXhDiRyelalaEGcaBL": one long word whose capitals jump about. */
export function randomName(name: string): boolean {
  const words = name.trim().split(/\s+/);
  if (words.length !== 1) return false;
  const word = words[0];
  if (word.length < 10 || !/^[A-Za-z]+$/.test(word)) return false;
  // Capitals after the first letter, as in "OdEmRBsGQII"; a real name has at most one or two.
  const inner = (word.slice(1).match(/[A-Z]/g) ?? []).length;
  const switches = (word.match(/[a-z][A-Z]|[A-Z][a-z]/g) ?? []).length;
  return inner >= 3 && switches >= 4;
}

/** Only digits, spaces and dashes, as in "3810511133". */
export const numberOnly = (message: string) => /^[\d\s+()-]{5,}$/.test(message.trim()) && !/[a-z]/i.test(message);

/** "k.ath.leen.dix.o.n80@gmail.com": Gmail ignores the dots, so bots scatter them to look new. */
export function dottedGmail(email: string): boolean {
  const [local, domain] = email.toLowerCase().split('@');
  if (!local || !/^(gmail|googlemail)\.com$/.test(domain ?? '')) return false;
  return (local.match(/\./g) ?? []).length >= 3;
}

const exampleSite = (website: string) => /^(https?:\/\/)?(www\.)?example\.(com|org|net)(\/.*)?$/i.test(website.trim());

/** Why this looks like a robot, or null for a person. The reason is for the logs, never for the sender. */
export function spamReason(input: SpamInput): string | null {
  if (typeof input.trap === 'string' && input.trap.trim()) return 'filled the hidden field';
  const elapsed = typeof input.elapsed === 'number' ? input.elapsed : Number(input.elapsed);
  if (Number.isFinite(elapsed) && elapsed >= 0 && elapsed < MIN_FILL_MS) return 'sent too fast';

  const hints = [
    numberOnly(input.message) && 'message is only a number',
    randomName(input.name) && 'name is random letters',
    dottedGmail(input.email) && 'dotted Gmail address',
    exampleSite(input.website) && 'example.com website',
  ].filter((h): h is string => !!h);
  // A number-only message or a random name is strong; any two hints together are enough.
  const strong = hints.some((h) => h === 'message is only a number' || h === 'name is random letters');
  return (strong && hints.length >= 2) || hints.length >= 3 ? hints.join(', ') : null;
}
