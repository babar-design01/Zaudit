import { createHash } from 'node:crypto';
import { PATHNAME_MAX, blobEnabled, names, serverless } from '@/lib/blob-store';
import type { Summary } from '@/lib/inbox';
import { countryName, csvCell, hostOf, type RunRecord } from '@/lib/usage';
import { dayKey } from '@/lib/weekly/schedule';

/**
 * People worth talking to: everyone who left an email, from their audits and
 * their messages together, with how interested they look and why.
 *
 * Nothing about a person is copied here. The list is worked out each time from
 * the audit log and the inbox, so deleting those takes the person off the list.
 * Only the team's own stage and note are stored, in an object's name, under a code made
 * from the email address rather than the address itself.
 */

export const STAGES = [
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'customer', label: 'Customer' },
  { id: 'closed', label: 'Not a lead' },
] as const;
export type Stage = (typeof STAGES)[number]['id'];

export const INTERESTS = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
] as const;
export type Interest = (typeof INTERESTS)[number]['id'];

export const NOTE_MAX = 200;

export type Mark = { stage: Stage; note: string; at: number };
export type Lead = {
  id: string;
  email: string;
  /** Only known when they have sent a message. */
  name: string;
  interest: Interest;
  /** The reasons behind `interest`, strongest first. */
  why: string[];
  stage: Stage;
  note: string;
  country: string | null;
  city: string | null;
  sites: string[];
  /** Newest first. */
  runs: RunRecord[];
  messages: Summary[];
  /** Their newest audit that has a score. */
  latest: RunRecord | null;
  firstSeen: number;
  lastSeen: number;
};

const DIR = '.data/leads';
const PREFIX = 'leads/';

export const leadId = (email: string) => createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 20);
const safeId = (id: string) => /^[a-f0-9]{20}$/.test(id);

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

function reasons(runs: RunRecord[], messages: Summary[], sites: number): { interest: Interest; why: string[] } {
  const plan = messages.find((m) => m.kind === 'plan');
  const help = messages.some((m) => m.kind === 'report');
  const days = new Set(runs.map((r) => dayKey(r.at))).size;
  const why = [
    plan && (plan.plan === 'Not sure yet' ? 'Asked about plans' : `Asked for the ${plan.plan} plan`),
    help && 'Asked for help with a report',
    messages.some((m) => m.kind === 'message') && 'Sent a message',
    runs.length > 0 && `Ran ${count(runs.length, 'audit')}${sites > 1 ? ` on ${sites} websites` : ''}${days > 1 ? ` over ${days} days` : ''}`,
  ].filter((s): s is string => !!s);
  const interest = plan || help ? 'high' : messages.length || days > 1 || sites > 1 ? 'medium' : 'low';
  return { interest, why };
}

/** The most interested first, then the most recent. */
export function leadsFrom(runs: RunRecord[], inbox: Summary[], marks: Map<string, Mark>): Lead[] {
  const people = new Map<string, { runs: RunRecord[]; messages: Summary[] }>();
  const person = (email: string) => {
    const key = email.trim().toLowerCase();
    let held = people.get(key);
    if (!held) people.set(key, (held = { runs: [], messages: [] }));
    return held;
  };
  // Our own weekly audits carry no email, so they never make a lead.
  for (const run of runs) if (run.email) person(run.email).runs.push(run);
  for (const message of inbox) person(message.email).messages.push(message);

  const order = INTERESTS.map((i) => i.id as string);
  return [...people.entries()]
    .map(([email, held]): Lead => {
      const byTime = held.runs.sort((a, b) => b.at - a.at);
      const messages = held.messages.sort((a, b) => b.at - a.at);
      const sites = [...new Set(byTime.map((r) => hostOf(r.url)))];
      const times = [...byTime, ...messages].map((x) => x.at);
      const mark = marks.get(leadId(email));
      return {
        id: leadId(email),
        email,
        name: messages[0]?.name ?? '',
        ...reasons(byTime, messages, sites.length),
        stage: mark?.stage ?? 'new',
        note: mark?.note ?? '',
        country: countryName(byTime[0]?.country ?? null),
        city: byTime[0]?.city ?? null,
        sites,
        runs: byTime,
        messages,
        latest: byTime.find((r) => r.status === 'scored') ?? null,
        firstSeen: Math.min(...times),
        lastSeen: Math.max(...times),
      };
    })
    .sort((a, b) => order.indexOf(a.interest) - order.indexOf(b.interest) || b.lastSeen - a.lastSeen);
}

export type LeadFilters = { q: string; interest: Interest | ''; /** Empty is everyone still to be won: new and contacted. */ stage: Stage | 'all' | '' };

export function readLeadFilters(ask: (name: string) => string): LeadFilters {
  return {
    q: ask('q').trim(),
    interest: INTERESTS.find((i) => i.id === ask('interest'))?.id ?? '',
    stage: ask('stage') === 'all' ? 'all' : (STAGES.find((s) => s.id === ask('stage'))?.id ?? ''),
  };
}

export function filterLeads(leads: Lead[], { q, interest, stage }: LeadFilters): Lead[] {
  const needle = q.toLowerCase();
  return leads.filter(
    (l) =>
      (!interest || l.interest === interest) &&
      (stage === 'all' || (stage ? l.stage === stage : l.stage === 'new' || l.stage === 'contacted')) &&
      (!needle || [l.email, l.name, l.country, l.note, ...l.sites, ...l.messages.map((m) => m.site)].some((field) => field?.toLowerCase().includes(needle))),
  );
}

export function leadsToCsv(leads: Lead[]): string {
  const head = 'email,name,interest,why,stage,note,websites,latest_score,audits,messages,country,city,first_seen,last_seen';
  const rows = leads.map((l) =>
    [
      l.email, l.name, l.interest, l.why.join('; '), STAGES.find((s) => s.id === l.stage)?.label, l.note, l.sites.join(' '), l.latest?.overall, l.runs.length, l.messages.length,
      l.country, l.city, new Date(l.firstSeen).toISOString(), new Date(l.lastSeen).toISOString(),
    ]
      .map(csvCell)
      .join(','),
  );
  return [head, ...rows].join('\r\n') + '\r\n';
}

/** Opens the reader's own mail app with a short note about this person's latest report. */
export function leadMail(lead: Lead, site: string): string {
  const hello = `Hi${lead.name ? ` ${lead.name.split(' ')[0]}` : ''},\n\n`;
  const run = lead.latest;
  const subject = run ? `Your UX report for ${hostOf(run.url)}` : 'Your message to ProCurveUX';
  const body = run ? `${hello}You ran a UX audit of ${hostOf(run.url)} with ProCurveUX, and it scored ${run.overall}/100.\n\nYour report: ${site}/report/${run.id}\n\n` : hello;
  return `mailto:${encodeURIComponent(lead.email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* -------------------------------------------------------- stage and note */

export function markName(id: string, mark: Mark): string {
  // Control characters cost six characters each once stored, and say nothing.
  const note = mark.note.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, NOTE_MAX);
  return `${PREFIX}${id}/${mark.at}-${Buffer.from(JSON.stringify({ s: mark.stage, n: note })).toString('base64url')}`;
}

/** The newest mark for each person. */
export function marksFrom(pathnames: string[]): Map<string, Mark> {
  const marks = new Map<string, Mark>();
  for (const name of pathnames) {
    const match = /^leads\/([a-f0-9]{20})\/(\d{13})-([A-Za-z0-9_-]+)$/.exec(name);
    if (!match || Number(match[2]) < (marks.get(match[1])?.at ?? 0)) continue;
    try {
      const { s, n } = JSON.parse(Buffer.from(match[3], 'base64url').toString('utf8')) as { s: string; n: string };
      const stage = STAGES.find((x) => x.id === s)?.id;
      if (stage) marks.set(match[1], { stage, note: String(n ?? ''), at: Number(match[2]) });
    } catch {
      // Not one of ours.
    }
  }
  return marks;
}

export async function listMarks(): Promise<Map<string, Mark>> {
  if (blobEnabled()) return marksFrom(await names(PREFIX));
  if (serverless()) return new Map();
  const { readFile } = await import('node:fs/promises');
  return marksFrom((await readFile(`${DIR}/marks.txt`, 'utf8').catch(() => '')).split('\n'));
}

export async function markLead(id: string, stage: Stage, note: string): Promise<void> {
  if (!safeId(id)) throw new Error('bad lead id');
  const name = markName(id, { stage, note, at: Date.now() });
  if (name.length > PATHNAME_MAX) throw new Error('note too long');
  if (blobEnabled()) {
    const before = await names(`${PREFIX}${id}/`);
    const { del, put } = await import('@vercel/blob');
    await put(name, '1', { access: 'private', contentType: 'text/plain', addRandomSuffix: false, allowOverwrite: true });
    // The newest mark wins either way, so old ones left behind do no harm.
    if (before.length) await del(before).catch(() => {});
    return;
  }
  if (serverless()) throw new Error('Storage is not set up on this deployment.');
  const { appendFile, mkdir } = await import('node:fs/promises');
  await mkdir(DIR, { recursive: true });
  await appendFile(`${DIR}/marks.txt`, name + '\n');
}
