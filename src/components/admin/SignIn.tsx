import { submitPassword } from '@/app/admin/actions';
import { Logo } from '@/components/site/Logo';
import { Button } from '@/components/ui';

export function SignIn({ error }: { error?: string }) {
  const message = error === 'limited' ? 'Too many attempts. Wait 15 minutes and try again.' : error ? 'That email and password do not match.' : null;
  return (
    <main className="admin-signin">
      <form action={submitPassword} className="admin-card">
        <Logo height={16} />
        <h1>Admin sign in</h1>
        <label>
          Email
          <input type="email" name="email" autoFocus autoComplete="username" aria-describedby="signin-email-hint" />
          <small id="signin-email-hint">Team members only. The owner leaves this empty.</small>
        </label>
        <label>
          Password
          <input type="password" name="password" required autoComplete="current-password" />
        </label>
        {message && (
          <p role="alert" className="admin-error">
            {message}
          </p>
        )}
        <Button type="submit" fullWidth>
          Sign in
        </Button>
      </form>
    </main>
  );
}
