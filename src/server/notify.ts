import "server-only";
import { sql, type Tx } from "./db";
import { sendEmail } from "./adapters/email";

type I18n = { fr: string; en: string };

/**
 * Service notifications are always created in-app; email follows the user's channel prefs.
 * Marketing notifications require an explicit consent (notification_prefs.marketing).
 */
export async function notify(userId: string, n: { kind: string; category?: "service" | "marketing"; title: I18n; body: I18n; link?: string }, tx?: Tx) {
  const q = tx ?? sql;
  const [u] = await q<{ email: string; locale: string; prefs: { email?: boolean; marketing?: boolean } }[]>`
    select u.email, coalesce(p.locale,'fr') as locale, coalesce(p.notification_prefs,'{}'::jsonb) as prefs
    from users u left join profiles p on p.user_id = u.id where u.id = ${userId} and u.status = 'active'`;
  if (!u) return;
  const category = n.category ?? "service";
  if (category === "marketing" && !u.prefs.marketing) return;
  await q`insert into notifications (user_id, category, kind, title, body, link) values (${userId}, ${category}, ${n.kind}, ${q.json(n.title)}, ${q.json(n.body)}, ${n.link ?? null})`;
  if (u.prefs.email !== false) {
    const lang = u.locale === "fr" ? "fr" : "en";
    // fire-and-forget outside the transaction
    queueMicrotask(() => {
      void sendEmail({ to: u.email, subject: `RIPOSE — ${n.title[lang]}`, template: n.kind, text: `${n.body[lang]}${n.link ? `\n\n${n.link}` : ""}`, category });
    });
  }
}
