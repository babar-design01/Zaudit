'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CountryOption } from './filters';

/**
 * The filter bar's country choice: a dropdown of checkboxes. The checkboxes are
 * the form's own `country` fields, so Apply sends every ticked one, including any
 * the search box is hiding at the time.
 */
export function CountryPicker({ options, selected }: { options: CountryOption[]; selected: string[] }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(selected);
  const [query, setQuery] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const panelId = useId();

  // Closes on a click outside it, or on Escape.
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', escape);
    search.current?.focus();
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const nameOf = (code: string) => options.find((o) => o.code === code)?.name ?? code;
  const label =
    picked.length === 0 ? 'All countries' : picked.length <= 2 ? picked.map(nameOf).join(', ') : `${nameOf(picked[0])} + ${picked.length - 1} more`;

  const q = query.trim().toLowerCase();
  const shown = (o: CountryOption) => !q || o.name.toLowerCase().includes(q) || o.code.toLowerCase() === q;
  const toggle = (code: string) => setPicked((now) => (now.includes(code) ? now.filter((c) => c !== code) : [...now, code]));
  const visible = options.filter(shown).map((o) => o.code);

  return (
    <div className="admin-country" ref={box}>
      <span className="admin-country-label" id={`${panelId}-label`}>
        Country
      </span>
      <button
        type="button"
        className="admin-country-button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={panelId}
        aria-labelledby={`${panelId}-label ${panelId}-value`}
        onClick={() => setOpen((o) => !o)}
      >
        <span id={`${panelId}-value`} className={picked.length ? undefined : 'admin-country-all'}>
          {label}
        </span>
        {picked.length > 0 && <b className="admin-country-count">{picked.length}</b>}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Kept in the page while closed, so the ticked boxes still go with the form. */}
      <div id={panelId} className="admin-country-panel" role="group" aria-label="Countries" hidden={!open}>
        <input ref={search} type="search" className="admin-country-search" placeholder="Find a country" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Find a country" />
        <div className="admin-country-tools">
          <button type="button" onClick={() => setPicked((now) => [...new Set([...now, ...visible])])} disabled={!visible.length}>
            {q ? 'Select shown' : 'Select all'}
          </button>
          <button type="button" onClick={() => setPicked([])} disabled={!picked.length}>
            Clear
          </button>
        </div>
        <ul className="admin-country-list">
          {options.map((o) => (
            <li key={o.code} hidden={!shown(o)}>
              <label>
                <input type="checkbox" name="country" value={o.code} checked={picked.includes(o.code)} onChange={() => toggle(o.code)} />
                <span>{o.name}</span>
                <small>{o.people}</small>
              </label>
            </li>
          ))}
          {!visible.length && <li className="admin-country-none">No country matches.</li>}
        </ul>
        <p className="admin-country-foot">Numbers are people. Press Apply to filter.</p>
      </div>
    </div>
  );
}
