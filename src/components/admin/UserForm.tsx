'use client';

import Link from 'next/link';
import { useActionState, useRef, useState } from 'react';
import { resetPassword, saveUser, type FormState, type Typed } from '@/app/admin/users/actions';
import type { Area, Level, Permissions } from '@/lib/admin-users';

type AreaInfo = { id: Area; label: string; editable: boolean; what: string };

const START: FormState = { error: null, field: null, typed: null };
const LEVELS: { id: Level; label: string }[] = [
  { id: 'none', label: 'No access' },
  { id: 'view', label: 'View' },
  { id: 'edit', label: 'Edit' },
];

/** A password to hand over: 16 letters and digits, without ones that look alike. */
function makePassword(): string {
  const letters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => letters[b % letters.length]).join('');
}

function PasswordField({ invalid, label, min }: { invalid: boolean; label: string; min: number }) {
  const field = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <label className="wide">
      {label}
      <span className="admin-password">
        <input
          ref={field}
          type={shown ? 'text' : 'password'}
          name="password"
          required
          minLength={min}
          maxLength={200}
          autoComplete="new-password"
          spellCheck={false}
          onChange={() => setCopied(false)}
          {...(invalid ? { 'aria-invalid': true, 'aria-describedby': 'user-error' } : {})}
        />
        <button type="button" className="admin-button quiet" onClick={() => setShown((s) => !s)} aria-pressed={shown}>
          {shown ? 'Hide' : 'Show'}
        </button>
        <button
          type="button"
          className="admin-button quiet"
          onClick={() => {
            if (!field.current) return;
            field.current.value = makePassword();
            setShown(true);
            setCopied(false);
          }}
        >
          Generate
        </button>
        <button
          type="button"
          className="admin-button quiet"
          onClick={async () => {
            if (!field.current?.value) return;
            await navigator.clipboard.writeText(field.current.value).catch(() => {});
            setCopied(true);
          }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </span>
      <small>At least {min} characters. Give it to them yourself, in person or by a private message. It is not shown again after saving.</small>
    </label>
  );
}

/** Adds a team member, or changes one's name, email and permissions. */
export function UserForm({ id, initial, areas, passwordMin }: { id?: string; initial?: Typed; areas: AreaInfo[]; passwordMin: number }) {
  const [state, save, saving] = useActionState<FormState, FormData>(saveUser, START);
  const value = state.typed ?? initial ?? { name: '', email: '', permissions: Object.fromEntries(areas.map((a) => [a.id, 'none'])) as Permissions };
  const [perms, setPerms] = useState<Permissions>(value.permissions);
  const invalid = (field: FormState['field']) => (state.field === field ? { 'aria-invalid': true, 'aria-describedby': 'user-error' } : {});
  const setAll = (level: Level) => setPerms(Object.fromEntries(areas.map((a) => [a.id, level === 'edit' && !a.editable ? 'view' : level])) as Permissions);
  const given = areas.filter((a) => perms[a.id] !== 'none').length;

  return (
    <form key={JSON.stringify(state.typed)} action={save} className="admin-form">
      {id && <input type="hidden" name="id" value={id} />}
      <label>
        Name
        <input type="text" name="name" defaultValue={value.name} maxLength={80} required autoComplete="off" {...invalid('name')} />
      </label>
      <label>
        Email
        <input type="email" name="email" defaultValue={value.email} maxLength={120} required autoComplete="off" spellCheck={false} {...invalid('email')} />
        <small>They sign in with this.</small>
      </label>
      {!id && <PasswordField invalid={state.field === 'password'} label="Password" min={passwordMin} />}

      <fieldset className="admin-perms wide">
        <legend>Permissions</legend>
        <div className="admin-perms-quick">
          <span>Set all to</span>
          <button type="button" className="admin-button quiet" onClick={() => setAll('none')}>
            No access
          </button>
          <button type="button" className="admin-button quiet" onClick={() => setAll('view')}>
            View
          </button>
          <button type="button" className="admin-button quiet" onClick={() => setAll('edit')}>
            Edit
          </button>
        </div>
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Page</th>
                {LEVELS.map((l) => (
                  <th scope="col" key={l.id} className="center">
                    {l.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {areas.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    {a.label}
                    <small>{a.what}</small>
                  </th>
                  {LEVELS.map((l) => {
                    const off = l.id === 'edit' && !a.editable;
                    return (
                      <td key={l.id} className="center">
                        {off ? (
                          <span className="admin-muted" title="Nothing on this page can be changed">
                            –
                          </span>
                        ) : (
                          <input
                            type="radio"
                            name={`perm_${a.id}`}
                            value={l.id}
                            checked={perms[a.id] === l.id}
                            onChange={() => setPerms({ ...perms, [a.id]: l.id })}
                            aria-label={`${a.label}: ${l.label}`}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <small>{given === 0 ? 'With no pages, they can sign in but see nothing.' : `They can open ${given} of ${areas.length} pages. Users is for the owner only.`}</small>
      </fieldset>

      {state.error && (
        <p id="user-error" role="alert" className="admin-error wide">
          {state.error}
        </p>
      )}
      <div className="admin-form-end wide">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : id ? 'Save changes' : 'Add user'}
        </button>
        <Link href="/admin/users" className="admin-clear">
          Cancel
        </Link>
      </div>
    </form>
  );
}

/** The owner sets a new password for someone who forgot theirs. */
export function ResetPasswordForm({ id, passwordMin }: { id: string; passwordMin: number }) {
  const [state, save, saving] = useActionState<FormState, FormData>(resetPassword, START);
  return (
    <form action={save} className="admin-form">
      <input type="hidden" name="id" value={id} />
      <PasswordField invalid={state.field === 'password'} label="New password" min={passwordMin} />
      {state.error && (
        <p id="user-error" role="alert" className="admin-error wide">
          {state.error}
        </p>
      )}
      <div className="admin-form-end wide">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Set new password'}
        </button>
      </div>
    </form>
  );
}
