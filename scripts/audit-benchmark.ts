/**
 * Runs the engine on a fixed set of real pages, twice each, and writes down
 * what it ruled. `npm run audit:benchmark`.
 *
 * One audit cannot show whether the engine is any good. A set that stays the
 * same can: which criteria never apply, which never fail, which pillars rest on
 * one or two rulings, and whether the same page gets the same answer twice.
 * Run it before and after a change to the rules and compare the two files.
 *
 * Only the measured part runs: the model is switched off, so it costs nothing.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { audit } from '../src/lib/audit/engine';
import type { AuditResult, Verdict } from '../src/lib/audit/types';

delete process.env.ANTHROPIC_API_KEY;
delete process.env.ANTHROPIC_AUTH_TOKEN;

/** One page of each kind the engine tells apart, all public. */
const PAGES: [string, string][] = [
  ['landing', 'https://www.procurveux.com/'],
  ['landing', 'https://stripe.com/'],
  ['pricing', 'https://basecamp.com/pricing'],
  ['contact', 'https://www.procurveux.com/contact'],
  ['login', 'https://github.com/login'],
  // On WordPress.com's addresses, which were once mistaken for a private network.
  ['landing', 'https://techcrunch.com/'],
  ['docs', 'https://developer.mozilla.org/en-US/docs/Web/HTML'],
  ['blog_article', 'https://www.procurveux.com/blog/automated-ux-audit'],
  ['listing', 'https://books.toscrape.com/'],
  ['product_detail', 'https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html'],
  ['unknown', 'https://news.ycombinator.com/'],
  // Does not exist, so the right answer is an error and no score.
  ['error_page', 'https://www.procurveux.com/pricing'],
];

const judged = (v: Verdict) => v === 'pass' || v === 'partial' || v === 'fail';

type Row = {
  expected: string;
  url: string;
  runs: { score: number | null; type: string; judged: number; total: number; seconds: number; pillars: Record<string, [number | null, number]>; verdicts: Record<string, Verdict>; failed: string[] }[];
  error?: string;
};

const brief = (r: AuditResult): Row['runs'][number] => ({
  score: r.overall,
  type: r.pageType.type,
  judged: r.coverage.assessed,
  total: r.coverage.total,
  seconds: Math.round(r.tookMs / 1000),
  pillars: Object.fromEntries(r.pillars.map((p) => [p.id, [p.score, p.counts.pass + p.counts.partial + p.counts.fail]])),
  verdicts: Object.fromEntries(r.criteria.map((c) => [c.id, c.verdict])),
  failed: r.criteria.flatMap((c) => c.checks).filter((c) => /^The measurement failed/.test(c.note ?? '')).map((c) => `${c.id}: ${c.note}`),
});

async function main() {
  const rows: Row[] = [];
  for (const [expected, url] of PAGES) {
    const row: Row = { expected, url, runs: [] };
    for (let i = 0; i < 2; i += 1) {
      try {
        row.runs.push(brief(await audit(url)));
      } catch (err) {
        row.error = err instanceof Error ? err.message : String(err);
        break;
      }
    }
    rows.push(row);
    const [a, b] = row.runs;
    const moved = a && b ? Object.keys(a.verdicts).filter((id) => a.verdicts[id] !== b.verdicts[id]) : [];
    console.log(`${expected.padEnd(15)}${(a?.type ?? '-').padEnd(15)}${String(a?.score ?? '-').padStart(4)}${String(b?.score ?? '-').padStart(4)}  judged ${a ? `${a.judged}/${a.total}` : '-'}  ${a?.seconds ?? '-'}s  changed: ${moved.join(' ') || 'none'}  ${url}${row.error ? `  ERROR ${row.error}` : ''}`);
  }

  const done = rows.filter((r) => r.runs.length);
  const first = done.map((r) => r.runs[0]);
  const ids = [...new Set(first.flatMap((r) => Object.keys(r.verdicts)))];
  const of = (id: string) => first.map((r) => r.verdicts[id]).filter(Boolean);
  const list = (label: string, hit: string[]) => console.log(`\n${label} (${hit.length}): ${hit.join(' ') || 'none'}`);
  list('Never judged on any page', ids.filter((id) => !of(id).some(judged)));
  list('Judged on 5 or more pages and never anything but a pass', ids.filter((id) => of(id).filter(judged).length >= 5 && of(id).filter(judged).every((v) => v === 'pass')));
  list('Judged on 5 or more pages and never a pass', ids.filter((id) => of(id).filter(judged).length >= 5 && !of(id).includes('pass')));
  console.log('\nRulings behind each pillar score (fewest, typical, most):');
  for (const p of Object.keys(first[0]?.pillars ?? {})) {
    const n = first.map((r) => r.pillars[p]?.[1] ?? 0).sort((x, y) => x - y);
    console.log(`  ${p.padEnd(15)}${n[0]}  ${n[Math.floor(n.length / 2)]}  ${n[n.length - 1]}`);
  }

  mkdirSync('.data/benchmark', { recursive: true });
  const file = `.data/benchmark/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  writeFileSync(file, JSON.stringify(rows, null, 1));
  console.log(`\nSaved to ${file}`);
}

void main().then(() => process.exit(0));
