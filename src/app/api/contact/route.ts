import { Resend } from 'resend';
import { verifyCaptcha } from '@/lib/captcha';
import { reportPath, saveMessage } from '@/lib/inbox';
import { esc } from '@/lib/mail';
import { PLAN_CHOICES } from '@/lib/plan-request';
import { TRAP_FIELD, spamReason } from '@/lib/spam';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/contact — "Send message", from the homepage and from a report.
 *
 * Keeps the message in the admin's inbox, and emails the team too when the
 * deployment has a mail key, a sender and somewhere to send it
 * (`CONTACT_RESEND_KEY` or `AUTH_RESEND_KEY`, `CONTACT_FROM` or
 * `AUTH_EMAIL_FROM`, and `CONTACT_TO`). Either one is enough. When neither
 * works it answers 503, which the form reads as "open the reader's own mail app
 * instead", so the message still reaches us by a different road.
 */

const MAX = { name: 120, email: 200, website: 300, phone: 40, country: 80, message: 4000 };

const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 5) return true;
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '');

export async function POST(request: Request) {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0] || 'local';
  if (limited(ip)) return Response.json({ error: 'That is a lot of messages. Try again in a few minutes.' }, { status: 429 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  // Before anything else is looked at, so a robot learns nothing from the answers.
  if (!(await verifyCaptcha(body.captcha, ip))) {
    return Response.json({ error: 'The check did not pass. Please try it again.' }, { status: 400 });
  }

  // A page opened before this was one field can still send the old two.
  const name = clean(body.name, MAX.name) || clean(`${clean(body.firstName, MAX.name)} ${clean(body.lastName, MAX.name)}`, MAX.name);
  const email = clean(body.email, MAX.email);
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX.message) : '';
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
    return Response.json({ error: 'Your name, a valid email and a message are all needed.' }, { status: 400 });
  }

  const website = clean(body.website, MAX.website);

  // A robot is told it worked, so it has nothing to learn from, but nothing is kept or sent.
  const robot = spamReason({ trap: body[TRAP_FIELD], elapsed: body.elapsed, name, email, website, message });
  if (robot) {
    console.info(`contact: dropped a robot's message (${robot})`);
    return Response.json({ ok: true });
  }
  // Sent as the label the form shows ("Pro", "Not sure yet"); anything else is dropped.
  const planText = clean(body.plan, 40);
  const plan = PLAN_CHOICES.find((c) => c.label === planText)?.label ?? '';
  // The form no longer asks for these, but a page opened before it changed can still send them.
  const phone = clean(body.phone, MAX.phone);
  const phoneCode = clean(body.phoneCode, 6);
  const country = clean(body.country, MAX.country);
  const reportUrl = clean(body.reportUrl, 400);
  const host = clean(body.host, 200);
  const score = typeof body.score === 'number' ? body.score : null;
  const findings = typeof body.findings === 'number' ? body.findings : null;

  const lines: [string, string][] = [
    ['Name', name],
    ['Email', email],
    ...(website ? ([['Website', website]] as [string, string][]) : []),
    ...(plan ? ([['Plan', plan]] as [string, string][]) : []),
    ...(phone ? ([['Phone', `${phoneCode} ${phone}`]] as [string, string][]) : []),
    ...(country ? ([['Country', country]] as [string, string][]) : []),
    // Only a message sent from a report has any of this to say.
    ...(reportUrl
      ? ([
          ['Site', host],
          ['Score', score == null ? 'not scored' : `${score}/100`],
          ['Issues', findings == null ? '—' : String(findings)],
          ['Report', reportUrl],
        ] as [string, string][])
      : []),
  ];

  const saved = await saveMessage({
    name,
    email,
    plan,
    website,
    message,
    report: reportUrl ? { path: reportPath(reportUrl), host, score, issues: findings } : null,
  });

  // Straight to the message in the admin, where it can be marked answered.
  const inAdmin = saved ? `${new URL(request.url).origin}/admin/inbox/${saved}` : null;
  const emailed = await tell({
    replyTo: email,
    subject: reportUrl ? `Free review request — ${host || 'a report'} — ${name}` : plan ? `Plan request: ${plan} — ${name}` : `ProCurveUX enquiry — ${name}`,
    text: `${lines.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${message}\n\n${inAdmin ? `Open in admin: ${inAdmin}\n` : ''}Reply to this email to answer ${name} directly.`,
    html:
      `<table>${lines.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:#6b7280">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` +
      `<p style="white-space:pre-wrap">${esc(message)}</p>` +
      (inAdmin ? `<p><a href="${esc(inAdmin)}" style="display:inline-block;padding:10px 16px;background:#0a0b0d;color:#ffffff;text-decoration:none;border-radius:4px;font-weight:600">Open in admin</a></p>` : '') +
      `<p style="color:#6b7280;font-size:13px">Reply to this email to answer ${esc(name)} directly.</p>`,
  });

  if (!saved && !emailed) return Response.json({ error: 'The message could not be kept or sent from the server.' }, { status: 503 });
  return Response.json({ ok: true });
}

/** Emails the team. False when mail is not set up, or when Resend refuses (an unverified domain, a revoked key). */
async function tell(mail: { replyTo: string; subject: string; text: string; html: string }): Promise<boolean> {
  const key = process.env.CONTACT_RESEND_KEY || process.env.AUTH_RESEND_KEY;
  const to = process.env.CONTACT_TO;
  // The sender must be on a domain verified in Resend (CONTACT_FROM, e.g.
  // "ProCurveUX <noreply@procurveux.com>"); there is no safe default to fall back on.
  const from = process.env.CONTACT_FROM || process.env.AUTH_EMAIL_FROM;
  if (!key || !to || !from) return false;
  try {
    const { error } = await new Resend(key).emails.send({ from, to, ...mail });
    // The reason goes to the logs for whoever fixes the setup.
    if (error) console.error('contact: Resend refused the message —', error.name, error.message);
    return !error;
  } catch (err) {
    console.error('contact: could not reach Resend —', err instanceof Error ? err.message : err);
    return false;
  }
}
