import type { Finding, Severity } from './types';

/**
 * The issues a reader is told about: one per check, with every place it
 * happens. The engine keeps a root cause per component so each is deducted
 * once, but a reader should meet "targets are too small" once, not three times.
 *
 * Every count of issues — the scan's closing line, the report, the severity
 * tiles, the extension's badge — is taken from this, so they cannot disagree.
 * Expert findings are never merged: each is its own judgement.
 */
export function mergeByRule(findings: Finding[]): Finding[] {
  const out: Finding[] = [];
  const first = new Map<string, Finding>();
  for (const f of findings) {
    const held = f.source === 'expert' ? undefined : first.get(f.ruleId);
    if (!held) {
      const copy = { ...f, evidence: [...f.evidence] };
      if (f.source !== 'expert') first.set(f.ruleId, copy);
      out.push(copy);
      continue;
    }
    held.evidence.push(...f.evidence);
    if (f.nielsen > held.nielsen) held.nielsen = f.nielsen;
  }
  return out;
}

/** How many issues of each severity, counted the way the report lists them. */
export function issueCounts(findings: Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
  // Same bands as the report's tiles: anything below Minor shows as Cosmetic.
  for (const f of mergeByRule(findings)) counts[f.nielsen >= 4 ? 4 : f.nielsen === 3 ? 3 : f.nielsen === 2 ? 2 : 1] += 1;
  return counts;
}
