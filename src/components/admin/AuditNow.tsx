'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { WeeklyRun } from '@/lib/weekly/store';

/** Runs one site's audit straight away. The weekly one still runs on its day. */
export function AuditNow({ id, people, canEmail }: { id: string; people: number; canEmail: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; bad: boolean } | null>(null);

  const run = async () => {
    setBusy(true);
    setSaid(null);
    try {
      const res = await fetch('/admin/weekly/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, email }) });
      const body = (await res.json().catch(() => ({}))) as { run?: WeeklyRun; error?: string };
      if (!body.run) setSaid({ text: body.error ?? 'The audit did not finish. Try again.', bad: true });
      else if (!body.run.ok) setSaid({ text: body.run.note ?? 'The audit did not finish.', bad: true });
      else setSaid({ text: `Scored ${body.run.score}/100.${body.run.sent ? ` Emailed to ${body.run.sent}.` : ''}${body.run.note ? ` ${body.run.note}` : ''}`, bad: !!body.run.note });
      router.refresh();
    } catch {
      setSaid({ text: 'The connection dropped. The audit may still finish, so check back in a minute.', bad: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-now">
      <button type="button" onClick={run} disabled={busy} className="admin-button">
        {busy ? 'Auditing…' : 'Audit now'}
      </button>
      {canEmail && people > 0 && (
        <label>
          <input type="checkbox" checked={email} disabled={busy} onChange={(e) => setEmail(e.target.checked)} />
          Email the result to {people === 1 ? '1 person' : `${people} people`}
        </label>
      )}
      <p role="status" className={said?.bad ? 'admin-error' : 'admin-muted'}>
        {busy ? 'This takes about half a minute. Keep the page open.' : said?.text}
      </p>
    </div>
  );
}
