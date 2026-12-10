import "server-only";
import { sql } from "../db";
import { env, integrations } from "../env";

/** Queue + send transactional email. Without RESEND_API_KEY, mails are stored as 'simulated'. */
export async function sendEmail(m: { to: string; subject: string; template: string; text: string; category?: "service" | "marketing"; payload?: Record<string, unknown> }) {
  const [row] = await sql<{ id: string }[]>`insert into email_outbox (to_email, template, subject, payload, category, status)
    values (${m.to}, ${m.template}, ${m.subject}, ${sql.json({ ...(m.payload ?? {}), text: m.text } as never)}, ${m.category ?? "service"}, 'queued') returning id`;
  if (!integrations.email) {
    await sql`update email_outbox set status = 'simulated', provider = 'none' where id = ${row!.id}`;
    return { simulated: true };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": row!.id },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text }),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string };
    await sql`update email_outbox set status = ${res.ok ? "sent" : "failed"}, provider = 'resend', provider_ref = ${body.id ?? null}, sent_at = now() where id = ${row!.id}`;
    return { simulated: false, ok: res.ok };
  } catch {
    await sql`update email_outbox set status = 'failed', provider = 'resend' where id = ${row!.id}`;
    return { simulated: false, ok: false };
  }
}
