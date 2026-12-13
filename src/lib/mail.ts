import { Resend } from 'resend';

/**
 * Mail the server sends on its own, through Resend. It shares the contact form's
 * settings: a key (`CONTACT_RESEND_KEY` or `AUTH_RESEND_KEY`) and a sender on a
 * domain verified in Resend (`CONTACT_FROM` or `AUTH_EMAIL_FROM`).
 */

const settings = () => ({
  key: process.env.CONTACT_RESEND_KEY || process.env.AUTH_RESEND_KEY,
  from: process.env.CONTACT_FROM || process.env.AUTH_EMAIL_FROM,
});

export function mailReady(): boolean {
  const { key, from } = settings();
  return !!key && !!from;
}

export type Mail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };

/**
 * One message per person, so nobody sees who else gets it. `once` names the
 * batch: asking twice with the same name sends it once.
 */
export async function sendMail(mails: Mail[], once: string): Promise<{ sent: number; error: string | null }> {
  const { key, from } = settings();
  if (!key || !from) return { sent: 0, error: 'Email is not set up yet.' };
  if (!mails.length) return { sent: 0, error: 'No one is on the list.' };
  try {
    const { error } = await new Resend(key).batch.send(
      mails.map((m) => ({ from, to: m.to, subject: m.subject, html: m.html, text: m.text, headers: m.headers })),
      { idempotencyKey: once },
    );
    if (error) {
      console.error('mail: Resend refused —', error.name, error.message);
      return { sent: 0, error: error.message.slice(0, 120) };
    }
    return { sent: mails.length, error: null };
  } catch (err) {
    return { sent: 0, error: (err instanceof Error ? err.message : String(err)).slice(0, 120) };
  }
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
