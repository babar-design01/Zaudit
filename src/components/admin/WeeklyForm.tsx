'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { saveSite, type SaveState, type Typed } from '@/app/admin/weekly/actions';

const EMPTY: Typed = { url: '', name: '', emails: '', goal: 'health', day: '1' };

/** Add a website, or change one: the address then stays as it is, so its history is all about one page. */
export function WeeklyForm({ id, initial, goals, days, maxEmails }: { id?: string; initial?: Typed; goals: { id: string; name: string }[]; days: readonly string[]; maxEmails: number }) {
  const [state, save, saving] = useActionState<SaveState, FormData>(saveSite, { error: null, field: null, typed: null });
  const value = state.typed ?? initial ?? EMPTY;
  const invalid = (field: SaveState['field']) => (state.field === field ? { 'aria-invalid': true, 'aria-describedby': 'weekly-error' } : {});

  return (
    // Keyed, so what was typed is put back after an error instead of being cleared with the form.
    <form key={JSON.stringify(value)} action={save} className="admin-form">
      {id && <input type="hidden" name="id" value={id} />}
      <label>
        Website address
        <input type="text" inputMode="url" name="url" defaultValue={value.url} placeholder="https://example.com" required readOnly={!!id} {...invalid('url')} />
      </label>
      <label>
        Name (optional)
        <input type="text" name="name" defaultValue={value.name} maxLength={80} placeholder="Client or project" />
      </label>
      <label className="wide">
        Email the result to
        <input type="text" inputMode="email" name="emails" defaultValue={value.emails} placeholder="name@company.com, other@company.com" required {...invalid('emails')} />
        <small>Up to {maxEmails}, separated by commas. Each person gets their own copy and can stop it from the email.</small>
      </label>
      <label>
        Every
        <select name="day" defaultValue={value.day}>
          {/* The week as the team reads it, from Monday. */}
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <option key={d} value={d}>
              {days[d]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Goal
        <select name="goal" defaultValue={value.goal}>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {state.error && (
        <p id="weekly-error" role="alert" className="admin-error wide">
          {state.error}
        </p>
      )}
      <div className="admin-form-end wide">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : id ? 'Save changes' : 'Add website'}
        </button>
        {id && (
          <Link href="/admin/weekly" className="admin-clear">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
