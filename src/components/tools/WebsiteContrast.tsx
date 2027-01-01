'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { ContrastScan } from '@/lib/tools/contrast-scan';

/*
 * "A whole page" on /color-contrast-checker: a page address in, every text
 * colour pair on it that fails WCAG out, each with the nearest colour that
 * passes. It is the audit's contrast rule on its own, so it ends by pointing at
 * the full audit for the other checks.
 */

export function WebsiteContrast({ onOpenPair, initialUrl = '' }: { onOpenPair: (fg: string, bg: string) => void; initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  // Filled in from a link after mount; the visitor still presses the button, so a link alone never runs a check.
  useEffect(() => {
    if (initialUrl) setUrl(initialUrl);
  }, [initialUrl]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<ContrastScan | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setError(null);
    setScan(null);
    try {
      const res = await fetch('/api/tools/contrast', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: url.trim() }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.error ?? 'That page could not be checked. Please try again.');
      else setScan(data as ContrastScan);
    } catch {
      setError('The check could not reach our server. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const host = scan ? new URL(scan.url).hostname.replace(/^www\./, '') : '';
  const auditHref = scan ? `/?audit=1&url=${encodeURIComponent(scan.url)}` : '/?audit=1';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <form onSubmit={submit} style={{ padding: 24, background: 'var(--bg-subtle)', border: '1px solid var(--border)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <label htmlFor="contrast-url" style={{ font: '500 14px/20px var(--font-sans)', color: 'var(--ink)' }}>
          Page address
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            id="contrast-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourwebsite.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            style={{ flex: '1 1 260px', minWidth: 0, minHeight: 48, padding: '0 14px', border: '1px solid var(--border-strong)', borderRadius: 6, background: 'var(--surface)', color: 'var(--ink)', font: '400 16px/24px var(--font-sans)' }}
          />
          <button
            type="submit"
            disabled={busy}
            style={{ flex: '0 0 auto', minHeight: 48, padding: '0 22px', border: 'none', borderRadius: 4, background: 'var(--ink)', color: 'var(--bg)', font: '600 14px/20px var(--font-sans)', letterSpacing: '0.06em', textTransform: 'uppercase', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1 }}
          >
            {busy ? 'Checking…' : 'Check every colour'}
          </button>
        </div>
        <p aria-live="polite" style={{ margin: 0, font: '400 13px/18px var(--font-sans)', color: 'var(--ink-muted)' }}>
          {busy ? 'Loading the page in a real browser and measuring every piece of text. This takes about 15 seconds.' : 'We load the page like a visitor would and measure the contrast of every piece of text on it. Free, no sign-up.'}
        </p>
        {error && (
          <p role="alert" style={{ margin: 0, font: '500 14px/20px var(--font-sans)', color: 'var(--critical)' }}>
            {error}
          </p>
        )}
      </form>

      {scan && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px 16px' }}>
            <h3 style={{ margin: 0, font: '600 20px/28px var(--font-sans)', color: 'var(--ink)' }}>
              {scan.failing === 0
                ? `No contrast failures on ${host}`
                : `${scan.failing} text ${scan.failing === 1 ? 'element fails' : 'elements fail'} on ${host}`}
            </h3>
            <span style={{ font: '400 14px/20px var(--font-sans)', color: 'var(--ink-muted)' }}>
              {scan.checked} checked
              {scan.pairs.length > 0 && ` · ${scan.pairs.length} colour ${scan.pairs.length === 1 ? 'pair' : 'pairs'} to fix`}
              {scan.unmeasured > 0 && ` · ${scan.unmeasured} on images or gradients, not measured`}
            </span>
          </div>

          {scan.pairs.length > 0 && (
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              {scan.pairs.map((p, i) => (
                <li
                  key={`${p.fg}${p.bg}${p.needs}`}
                  style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', padding: 16, background: 'var(--surface)', borderTop: i ? '1px solid var(--border)' : undefined }}
                >
                  <span aria-hidden="true" style={{ flex: 'none', width: 56, height: 56, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, background: p.bg, color: p.fg, border: '1px solid var(--border)', font: '600 20px/1 var(--font-sans)' }}>
                    Aa
                  </span>
                  <span style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ font: '600 15px/22px var(--font-sans)', color: 'var(--ink)' }}>
                      {p.fg} on {p.bg} · {p.ratio.toFixed(2)}:1 <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>(needs {p.needs}:1{p.needs === 3 ? ', large text' : ''})</span>
                    </span>
                    {p.examples.length > 0 && (
                      <span style={{ font: '400 14px/20px var(--font-sans)', color: 'var(--ink-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        “{p.examples.join('”, “')}”{p.count > p.examples.length && ` and ${p.count - p.examples.length} more`}
                      </span>
                    )}
                  </span>
                  <span style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 4, background: p.fix.hex, border: '1px solid var(--border)' }} />
                    <span style={{ font: '500 14px/20px var(--font-sans)', color: 'var(--ink)' }}>
                      Use {p.fix.hex} <span style={{ color: 'var(--ink-muted)' }}>({p.fix.ratio.toFixed(2)}:1)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenPair(p.fg, p.bg)}
                      style={{ minHeight: 36, padding: '0 12px', border: '1px solid var(--border-strong)', borderRadius: 4, background: 'var(--surface)', color: 'var(--ink)', font: '600 13px/18px var(--font-sans)', cursor: 'pointer' }}
                    >
                      Try it
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '20px 24px', borderRadius: 8, background: 'var(--blue-tint)' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 320px' }}>
              <span style={{ font: '600 16px/24px var(--font-sans)', color: 'var(--ink)' }}>Contrast is 1 of 100+ checks.</span>
              <span style={{ font: '400 14px/22px var(--font-sans)', color: 'var(--ink-secondary)' }}>
                The full audit also checks usability, layout, forms, mobile and accessibility on {host}, with the element and the fix for each issue.
              </span>
            </span>
            <a href={auditHref} data-cta="primary" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 48, padding: '0 22px', borderRadius: 2, background: 'var(--ink)', color: '#fff', font: '600 14px/20px var(--font-sans)', letterSpacing: '0.1em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
              Run the full audit
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
