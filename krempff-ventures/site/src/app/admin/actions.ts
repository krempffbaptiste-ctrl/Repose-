"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { APPT_MODE, STAGES, STATUS } from "@/lib/labels";
import type { FormState } from "@/lib/validation";
import { createInvitation, requireAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { addStageMissions, getDossier, touch, updateDossier } from "@/server/dossiers";
import { audit } from "@/server/guard";

const id = z.uuid();
const keys = <T extends object>(o: T) => Object.keys(o) as [Extract<keyof T, string>, ...Extract<keyof T, string>[]];
const stage = z.enum(keys(STAGES));
const optDate = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).transform((s) => s || null);
const localDt = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Indiquez une date et une heure.");
const refresh = (d: string) => { revalidatePath(`/admin/dossiers/${d}`); revalidatePath("/admin"); };

export async function saveDossier(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ id, status: z.enum(keys(STATUS)), stage, offerId: z.string().max(40).transform((s) => s || null), isPilot: z.string().optional(), notes: z.string().max(10_000) }).parse(Object.fromEntries(form));
  await updateDossier(p.id, { ...p, isPilot: p.isPilot === "on" });
  await audit(u.id, `dossier.update:${p.status}`, p.id);
  refresh(p.id);
}
export async function openStage(form: FormData) {
  const u = await requireAdmin();
  const d = id.parse(form.get("dossierId")), s = stage.parse(form.get("stage"));
  await addStageMissions(d, s); await audit(u.id, `missions.template:${s}`, d); refresh(d);
}
export async function addMission(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ dossierId: id, stage, title: z.string().trim().min(3).max(200), due: optDate }).parse(Object.fromEntries(form));
  await db()`insert into missions (dossier_id, stage, title, due_date) values (${p.dossierId}, ${p.stage}, ${p.title}, ${p.due}) on conflict (dossier_id, stage, title) do update set due_date = excluded.due_date`;
  await audit(u.id, "mission.create", p.dossierId); refresh(p.dossierId);
}
export async function saveMission(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ id, dossierId: id, status: z.enum(["a_faire", "en_cours", "livree"]), due: optDate }).parse(Object.fromEntries(form));
  await db()`update missions set status = ${p.status}, due_date = ${p.due}, delivered_at = case when ${p.status} = 'livree' then coalesce(delivered_at, now()) end where id = ${p.id} and dossier_id = ${p.dossierId}`;
  await audit(u.id, `mission.update:${p.status}`, p.id); refresh(p.dossierId);
}
export async function addAppointment(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ dossierId: id, topic: z.string().trim().min(3).max(160), mode: z.enum(keys(APPT_MODE)), startsAt: localDt }).parse(Object.fromEntries(form));
  await db()`insert into appointments (dossier_id, topic, mode, starts_at, status, requested_by) values (${p.dossierId}, ${p.topic}, ${p.mode}, ${p.startsAt}::text::timestamp at time zone 'Europe/Paris', 'confirme', 'admin')`;
  await touch(p.dossierId); await audit(u.id, "appointment.create", p.dossierId); refresh(p.dossierId); revalidatePath("/admin/rendez-vous");
}
export async function saveAppointment(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ id, dossierId: id, status: z.enum(["confirme", "realise", "annule"]), startsAt: z.union([localDt, z.literal("")]).optional() }).parse(Object.fromEntries(form));
  // « Confirmer » sans date est sans effet : la contrainte en base l'interdit aussi.
  await db()`update appointments set status = ${p.status}, starts_at = coalesce(${p.startsAt || null}::text::timestamp at time zone 'Europe/Paris', starts_at)
    where id = ${p.id} and dossier_id = ${p.dossierId} and (${p.status} = 'annule' or coalesce(${p.startsAt || null}::text, starts_at::text) is not null)`;
  await audit(u.id, `appointment.${p.status}`, p.id); refresh(p.dossierId); revalidatePath("/admin/rendez-vous");
}
const decimal = z.string().trim().transform((s) => s.replace(/\s/g, "").replace(",", ".")).pipe(z.string().regex(/^-?\d{1,12}(\.\d{1,4})?$/, "Nombre attendu."));
export async function addResult(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const values = Object.fromEntries([...form].filter(([k]) => !k.startsWith("$"))) as Record<string, string>;
  const p = z.object({ dossierId: id, indicator: z.string().trim().min(3, "Nommez l'indicateur.").max(120), unit: z.string().trim().min(1, "Précisez l'unité.").max(40), baseline: decimal, value: decimal, period: z.string().trim().min(3, "Précisez la période.").max(120), evidence: z.string().trim().min(5, "Indiquez la pièce justificative.").max(500) }).safeParse(values);
  if (!p.success) return { message: p.error.issues[0]!.message, values };
  const r = p.data;
  await db()`insert into results (dossier_id, indicator, unit, baseline, value, period, evidence) values (${r.dossierId}, ${r.indicator}, ${r.unit}, ${r.baseline}, ${r.value}, ${r.period}, ${r.evidence})`;
  await audit(u.id, "result.create", r.dossierId); refresh(r.dossierId);
  return { ok: true };
}
export async function resultAction(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ id, dossierId: id, do: z.enum(["verify", "publish", "unpublish", "delete"]) }).parse(Object.fromEntries(form));
  const sql = db();
  if (p.do === "verify") await sql`update results set verified_at = now() where id = ${p.id} and verified_at is null`;
  if (p.do === "publish") await sql`update results set published = true where id = ${p.id} and verified_at is not null and client_consent_at is not null`;
  if (p.do === "unpublish") await sql`update results set published = false where id = ${p.id}`;
  if (p.do === "delete") await sql`delete from results where id = ${p.id}`;
  await audit(u.id, `result.${p.do}`, p.id); refresh(p.dossierId); revalidatePath("/resultats");
}
/** Ouvre l'espace de l'entrepreneur. Le lien n'est affiché qu'une fois : aucun e-mail n'est envoyé automatiquement. */
export async function inviteEntrepreneur(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireAdmin();
  const d = await getDossier(id.parse(form.get("dossierId")));
  if (!d) return { message: "Dossier introuvable." };
  const [user] = await db()<{ id: string; role: string }[]>`insert into users (email, name, role) values (${d.email}, ${d.first_name}, 'entrepreneur') on conflict (email) do update set email = excluded.email returning id, role`;
  if (user!.role !== "entrepreneur") return { message: "Cette adresse est celle d'un administrateur : impossible d'ouvrir un espace entrepreneur." };
  await db()`update dossiers set user_id = ${user!.id} where id = ${d.id}`;
  const token = await createInvitation(user!.id);
  await audit(u.id, "account.invite", d.id);
  return { ok: true, ref: `${process.env.APP_URL ?? "http://localhost:3000"}/espace/activer?jeton=${token}`, values: { email: d.email, name: d.first_name } };
}
export async function deleteDossier(form: FormData) {
  const u = await requireAdmin();
  const d = await getDossier(id.parse(form.get("id")));
  if (!d || form.get("ref") !== d.ref) redirect(`/admin/dossiers/${d?.id ?? ""}?erreur=ref`);
  await db().begin(async (tx) => {
    await tx`delete from dossiers where id = ${d.id}`;
    if (d.user_id) await tx`delete from users where id = ${d.user_id} and role = 'entrepreneur' and not exists (select 1 from dossiers where user_id = ${d.user_id})`;
  });
  await audit(u.id, "dossier.delete", d.ref);
  redirect("/admin/dossiers");
}
export async function handleMessage(form: FormData) {
  const u = await requireAdmin(); const m = id.parse(form.get("id"));
  await db()`update messages set handled_at = case when handled_at is null then now() end where id = ${m}`;
  await audit(u.id, "message.toggle", m); revalidatePath("/admin/messages");
}
export async function saveOffer(form: FormData) {
  const u = await requireAdmin();
  const p = z.object({ id: z.string().max(40), price: z.coerce.number().int().min(0).max(100_000), rate: z.coerce.number().min(0).max(30), validated: z.string().optional() }).parse(Object.fromEntries(form));
  await db()`update offers set price_cents = case when billing = 'free' then 0 else ${p.price * 100}::int end, variable_rate_bp = case when program = 'SCALE' then ${Math.round(p.rate * 100)}::int else 0 end, is_hypothesis = ${p.validated !== "on"}, updated_at = now() where id = ${p.id}`;
  await audit(u.id, `offer.update:${p.price}/${p.rate}`, p.id); revalidatePath("/admin/offres"); revalidatePath("/programmes");
}
