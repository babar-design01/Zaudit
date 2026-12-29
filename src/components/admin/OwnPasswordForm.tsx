'use client';

import { useActionState } from 'react';
import { changeOwnPassword, type OwnState } from '@/app/admin/users/actions';

/** A team member choosing a new password. Other devices are signed out; this one stays in. */
export function OwnPasswordForm({ min }: { min: number }) {
  const [state, save, saving] = useActionState<OwnState, FormData>(changeOwnPassword, { error: null, done: false });
  return (
    <form action={save} className="admin-form">
      <label className="wide">
        Current password
        <input type="password" name="current" required autoComplete="current-password" />
      </label>
      <label className="wide">
        New password
        <input type="password" name="password" required minLength={min} maxLength={200} autoComplete="new-password" />
        <small>At least {min} characters.</small>
      </label>
      {state.error && (
        <p role="alert" className="admin-error wide">
          {state.error}
        </p>
      )}
      {state.done && (
        <p role="status" className="admin-notice admin-good wide">
          Password changed. Other devices were signed out.
        </p>
      )}
      <div className="admin-form-end wide">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Change password'}
        </button>
      </div>
    </form>
  );
}
