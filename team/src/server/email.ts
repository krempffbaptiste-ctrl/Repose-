import "server-only";
import { asSystem, sql, type Tx } from "./db";
import { env, integrations } from "./env";
import { translate, type Key } from "@/i18n";

/** E-mails contain no HR data: only a link back to the platform. Queued in the same transaction as the event. */
export async function queueEmail(tx: Tx, to: string, template: "invite" | "reset" | "notice", locale: string, params: Record<string, string>) {
  await tx`insert into email_outbox (recipient, subject, body) values (${to}, ${translate(locale, `mail.${template}.subject` as Key, params)}, ${translate(locale, `mail.${template}.body` as Key, params)})`;
}

/** Without RESEND_API_KEY nothing leaves the server: messages are marked "simulated" and the UI says so. */
export async function deliverEmails(limit = 50) {
  if (!integrations.email) {
    return { simulated: (await sql`update email_outbox set status = 'simulated' where status = 'queued'`).count, sent: 0, failed: 0 };
  }
  let sent = 0, failed = 0;
  await asSystem(async (tx) => {
    const rows = await tx<{ id: string; recipient: string; subject: string; body: string; attempts: number }[]>`
      select id, recipient, subject, body, attempts from email_outbox where status = 'queued' order by created_at limit ${limit} for update skip locked`;
    for (const m of rows) {
      const ok = await fetch("https://api.resend.com/emails", {
        method: "POST", signal: AbortSignal.timeout(10_000),
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": m.id },
        body: JSON.stringify({ from: env.EMAIL_FROM, to: m.recipient, subject: m.subject, text: m.body }),
      }).then((r) => r.ok, () => false);
      if (ok) sent++; else failed++;
      await tx`update email_outbox set status = ${ok ? "sent" : m.attempts >= 4 ? "failed" : "queued"}, attempts = attempts + 1, sent_at = ${ok ? new Date() : null} where id = ${m.id}`;
    }
  });
  return { simulated: 0, sent, failed };
}

export const emailStatus = async () => ({
  connected: integrations.email, from: env.EMAIL_FROM,
  counts: await sql<{ status: string; n: number }[]>`select status, count(*)::int n from email_outbox where created_at > now() - interval '30 days' group by status order by status`,
});
/** Lets an administrator prove the whole chain works. Only ever to their own address. */
export async function sendTestEmail(u: { email: string; locale: string }) {
  await asSystem((tx) => queueEmail(tx, u.email, "notice", u.locale, { url: env.APP_URL }));
  return deliverEmails();
}
