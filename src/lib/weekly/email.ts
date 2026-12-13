import { mergeByRule } from '@/lib/audit/issues';
import { SEVERITY_NAME } from '@/lib/audit/framework';
import type { AuditResult } from '@/lib/audit/types';
import { esc, type Mail } from '@/lib/mail';
import { hostOf } from '@/lib/usage';
import type { WeeklySite } from './store';

/**
 * The weekly email: the score, how it moved, what is new, what got fixed and
 * the first three things to do. Tables and inline styles, because that is what
 * mail apps render. Everything from an audited page goes in escaped.
 */

type Named = { rule: string; name: string };
const issuesOf = (r: AuditResult): Named[] => mergeByRule(r.findings).filter((f) => f.source !== 'expert').map((f) => ({ rule: f.ruleId, name: f.checkName }));

/** What changed between two audits of one page, by check. */
export function changes(now: AuditResult, before: AuditResult | null): { fresh: string[]; fixed: string[] } {
  if (!before) return { fresh: [], fixed: [] };
  const a = issuesOf(now);
  const b = issuesOf(before);
  const has = (list: Named[], rule: string) => list.some((x) => x.rule === rule);
  return { fresh: a.filter((x) => !has(b, x.rule)).map((x) => x.name), fixed: b.filter((x) => !has(a, x.rule)).map((x) => x.name) };
}

export function movement(now: number | null, before: number | null | undefined): string {
  if (now == null || before == null) return '';
  if (now === before) return 'same as last time';
  return now > before ? `up ${now - before} from ${before}` : `down ${before - now} from ${before}`;
}

const INK = '#0a0b0d';
const MUTED = '#636a78';
const p = (html: string, style = '') => `<p style="margin:0 0 12px;font:400 15px/24px Arial,sans-serif;color:${INK};${style}">${html}</p>`;
const heading = (text: string) => `<p style="margin:24px 0 8px;font:700 15px/22px Arial,sans-serif;color:${INK}">${esc(text)}</p>`;
const bullets = (items: string[]) => `<ul style="margin:0 0 12px;padding-left:20px;font:400 15px/24px Arial,sans-serif;color:${INK}">${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

export function weeklyMail(input: { site: WeeklySite; to: string; result: AuditResult; before: AuditResult | null; reportUrl: string; stopUrl: string; stopPost: string }): Mail {
  const { site, to, result, before, reportUrl, stopUrl, stopPost } = input;
  const name = site.name || hostOf(site.url);
  const issues = mergeByRule(result.findings).length;
  const critical = result.counts[4] ?? 0;
  const moved = movement(result.overall, before?.overall);
  const { fresh, fixed } = changes(result, before);
  // Worst first. The report's own ranking also weighs how often a fault repeats, which can put a
  // repeated minor one above the single critical one the line above has just announced.
  const first = mergeByRule(result.findings)
    .filter((f) => f.source !== 'expert')
    .sort((a, b) => b.nielsen - a.nielsen || b.evidence.length - a.evidence.length)
    .slice(0, 3);
  const summary = `${issues} issue${issues === 1 ? '' : 's'} found${critical ? `, ${critical} critical` : ''}.`;
  const list = (items: string[]) => (items.length > 5 ? [...items.slice(0, 5), `and ${items.length - 5} more`] : items);

  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:24px 12px;background:#f5f7fb">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e8ea;border-radius:8px"><tr><td style="padding:28px 24px">
${p(`Weekly website audit · ${esc(hostOf(site.url))}`, `font-size:13px;color:${MUTED}`)}
<h1 style="margin:0 0 16px;font:700 22px/30px Arial,sans-serif;color:${INK}">${esc(name)}</h1>
<p style="margin:0;font:700 44px/48px Arial,sans-serif;color:${INK}">${result.overall}<span style="font-size:16px;color:${MUTED}"> /100 · ${esc(result.band ?? '')}</span></p>
${moved ? p(esc(moved[0].toUpperCase() + moved.slice(1)) + '.', `margin-top:4px;color:${MUTED}`) : ''}
${p(esc(summary), 'margin-top:12px')}
${first.length ? heading('Fix these first') + `<ol style="margin:0 0 12px;padding-left:20px;font:400 15px/24px Arial,sans-serif;color:${INK}">${first.map((x) => `<li><b>${esc(x.checkName)}</b> (${esc(SEVERITY_NAME[x.nielsen])})</li>`).join('')}</ol>` : ''}
${fresh.length ? heading('New since the last audit') + bullets(list(fresh)) : ''}
${fixed.length ? heading('No longer found') + bullets(list(fixed)) : ''}
<p style="margin:24px 0 0"><a href="${esc(reportUrl)}" style="display:inline-block;padding:14px 22px;background:${INK};color:#ffffff;font:700 14px/20px Arial,sans-serif;text-decoration:none;border-radius:2px">Open the full report</a></p>
</td></tr></table>
<p style="max-width:560px;margin:16px auto 0;font:400 12px/18px Arial,sans-serif;color:${MUTED}">You get this because your address was added to the weekly audit of ${esc(hostOf(site.url))} on ProCurveUX. <a href="${esc(stopUrl)}" style="color:${MUTED}">Stop these emails</a></p>
</td></tr></table></body></html>`;

  const text = [
    `Weekly website audit: ${name} (${hostOf(site.url)})`,
    '',
    `Score: ${result.overall}/100, ${result.band ?? ''}${moved ? ` (${moved})` : ''}`,
    summary,
    ...(first.length ? ['', 'Fix these first', ...first.map((x, i) => `${i + 1}. ${x.checkName} (${SEVERITY_NAME[x.nielsen]})`)] : []),
    ...(fresh.length ? ['', 'New since the last audit', ...list(fresh).map((x) => `- ${x}`)] : []),
    ...(fixed.length ? ['', 'No longer found', ...list(fixed).map((x) => `- ${x}`)] : []),
    '',
    `Full report: ${reportUrl}`,
    '',
    `You get this because your address was added to the weekly audit of ${hostOf(site.url)} on ProCurveUX. Stop these emails: ${stopUrl}`,
  ].join('\n');

  return {
    to,
    // A header cannot hold a line break, and the name is typed by a person.
    subject: `${name.replace(/[\r\n]+/g, ' ')}: ${result.overall}/100 this week${moved && moved !== 'same as last time' ? ` (${moved.replace(/ from.*/, '')})` : ''}`,
    html,
    text,
    headers: { 'List-Unsubscribe': `<${stopPost}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
