"use server";
import { integrations } from "@/server/env";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { asSystem, sql, withUser } from "@/server/db";
import { clientFingerprint, getCurrentUser, hasPerm, requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { notify } from "@/server/notify";
import { sendEmail } from "@/server/adapters/email";
import { audit } from "@/server/audit";
import { getI18n } from "@/i18n/server";

export type FormState = { error?: string; ok?: string } | null;
const CATS = ["question", "refund", "lost_item", "access_problem", "technical", "booking", "billing", "human_contact", "privacy"] as const;
const schema = z.object({
  category: z.enum(CATS), subject: z.string().trim().min(3).max(200), message: z.string().trim().min(5).max(5000),
  bookingId: z.string().uuid().or(z.literal("")).optional(), email: z.string().trim().toLowerCase().email().max(254).optional(),
});

export async function createTicketAction(_: FormState, form: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const user = await getCurrentUser();
  const { ipHash } = await clientFingerprint();
  if (!(await rateLimit(`ticket:${user?.id ?? ipHash}`, 5, 3600))) return { error: t("support.page.errorRate") };
  const p = schema.safeParse(Object.fromEntries(form));
  if (!p.success || (!user && !p.data.email)) return { error: t("support.page.invalid") };
  if (!user && !(await rateLimit(`ticket:email:${p.data.email!.toLowerCase()}`, 3, 3600))) return { error: t("support.page.errorRate") };
  const d = p.data;
  let ref: string;
  if (user) {
    ref = await withUser(user.id, async (tx) => {
      // a booking may only be linked if it belongs to the user (RLS on bookings)
      const [b] = d.bookingId ? await tx<{ id: string; location_id: string }[]>`select id, location_id from bookings where id = ${d.bookingId} and user_id = ${user.id}` : [];
      const [tk] = await tx<{ id: string; reference: string }[]>`insert into support_tickets (user_id, category, subject, booking_id, location_id) values (${user.id}, ${d.category}, ${d.subject}, ${b?.id ?? null}, ${b?.location_id ?? null}) returning id, reference`;
      await tx`insert into support_messages (ticket_id, author_id, body) values (${tk!.id}, ${user.id}, ${d.message})`;
      return tk!.reference;
    });
    await notify(user.id, { kind: "support_ticket", title: { fr: `Demande ${ref} reçue`, en: `Request ${ref} received` }, body: { fr: "Un membre de l'équipe vous répondra.", en: "A team member will answer you." }, link: "/support" });
    revalidatePath("/support");
    return { ok: [t("support.page.sent", { ref }), integrations.email ? "" : t("support.page.emailSimulated")].filter(Boolean).join(" ") };
  }
  ref = await asSystem(async (tx) => {
    const [tk] = await tx<{ id: string; reference: string }[]>`insert into support_tickets (contact_email, category, subject) values (${d.email!}, ${d.category}, ${d.subject}) returning id, reference`;
    await tx`insert into support_messages (ticket_id, body) values (${tk!.id}, ${d.message})`;
    return tk!.reference;
  });
  await sendEmail({ to: d.email!, template: "support_ticket_received", subject: `RIPOSE — ${ref}`, text: `Nous avons bien reçu votre demande ${ref}. / We received your request ${ref}.` });
  return { ok: [t("support.page.sentAnon", { ref }), integrations.email ? "" : t("support.page.emailSimulated")].filter(Boolean).join(" ") };
}

async function ticketAccess(userId: string, ticketId: string) {
  const [tk] = await sql<{ id: string; user_id: string | null; location_id: string | null; contact_email: string | null; reference: string }[]>`select id, user_id, location_id, contact_email, reference from support_tickets where id = ${ticketId}`;
  if (!tk) return null;
  const staff = (await hasPerm(userId, "support.manage", tk.location_id)) || (await hasPerm(userId, "support.manage"));
  if (tk.user_id !== userId && !staff) return null;
  return { tk, staff };
}

export async function replyAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getI18n();
  const id = String(form.get("ticketId") ?? "");
  const body = String(form.get("body") ?? "").trim().slice(0, 5000);
  if (!z.string().uuid().safeParse(id).success || body.length < 2) return { error: t("support.page.invalid") };
  if (!(await rateLimit(`reply:${user.id}`, 30, 3600))) return { error: t("support.page.errorRate") };
  const acc = await ticketAccess(user.id, id);
  if (!acc) return { error: t("common.errors.forbiddenText") };
  const asStaff = acc.staff && acc.tk.user_id !== user.id;
  await asSystem(async (tx) => {
    await tx`insert into support_messages (ticket_id, author_id, is_staff, body) values (${id}, ${user.id}, ${asStaff}, ${body})`;
    await tx`update support_tickets set status = ${asStaff ? "pending_customer" : "open"}, updated_at = now() where id = ${id}`;
  });
  if (asStaff) {
    await audit({ actorId: user.id, action: "support.reply", entity: "support_ticket", entityId: id, locationId: acc.tk.location_id });
    if (acc.tk.user_id) await notify(acc.tk.user_id, { kind: "support_reply", title: { fr: `Réponse à ${acc.tk.reference}`, en: `Reply to ${acc.tk.reference}` }, body: { fr: "L'équipe RIPOSE vous a répondu.", en: "The RIPOSE team replied." }, link: `/support/tickets/${id}` });
    else if (acc.tk.contact_email) await sendEmail({ to: acc.tk.contact_email, template: "support_reply", subject: `RIPOSE — ${acc.tk.reference}`, text: body });
  }
  revalidatePath(`/support/tickets/${id}`);
  return { ok: t("support.page.replied") };
}

export async function setTicketStatusAction(form: FormData) {
  const user = await requireUser();
  const id = String(form.get("ticketId") ?? "");
  const status = String(form.get("status"));
  if (!["resolved", "open", "closed"].includes(status)) return;
  const acc = await ticketAccess(user.id, id);
  if (!acc) redirect("/forbidden");
  await sql`update support_tickets set status = ${status}, updated_at = now() where id = ${id}`;
  if (acc.staff) await audit({ actorId: user.id, action: `support.${status}`, entity: "support_ticket", entityId: id, locationId: acc.tk.location_id });
  revalidatePath(`/support/tickets/${id}`);
}
