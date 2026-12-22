"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { passwordSchema, type FormState } from "@/lib/validation";
import { createSession, destroySession, redeemInvitation, requireUser, verifyPassword } from "@/server/auth";
import { db } from "@/server/db";
import { cancelOwnAppointment, requestAppointment, setPublicationConsent } from "@/server/dossiers";
import { clientIp, rateLimit } from "@/server/guard";

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const allowed = (await rateLimit(`login:${email}`, 8, 900)) && (await rateLimit(`login-ip:${await clientIp()}`, 30, 900));
  if (!allowed) return { message: "Trop de tentatives. Réessayez dans 15 minutes.", values: { email } };
  const [u] = await db()<{ id: string; role: string; password_hash: string | null }[]>`select id, role, password_hash from users where email = ${email} and disabled_at is null`;
  if (!(await verifyPassword(password, u?.password_hash ?? null)) || !u) return { message: "E-mail ou mot de passe incorrect.", values: { email } };
  await createSession(u.id);
  redirect(u.role === "admin" ? "/admin" : "/espace");
}
export async function activate(_: FormState, form: FormData): Promise<FormState> {
  if (!(await rateLimit(`activate:${await clientIp()}`, 10, 900))) return { message: "Trop de tentatives. Réessayez dans 15 minutes." };
  const p = passwordSchema.safeParse(form.get("password"));
  if (!p.success) return { errors: { password: p.error.issues[0]!.message } };
  if (p.data !== form.get("confirm")) return { errors: { confirm: "Les deux mots de passe sont différents." } };
  const userId = await redeemInvitation(String(form.get("token") ?? ""), p.data);
  if (!userId) return { message: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau à votre interlocuteur." };
  await createSession(userId);
  redirect("/espace");
}
export async function signOut() { await destroySession(); redirect("/espace/connexion"); }

const id = z.uuid();
export async function askAppointment(_: FormState, form: FormData): Promise<FormState> {
  const u = await requireUser();
  const p = z.object({ dossierId: id, topic: z.string().trim().min(3, "Précisez le sujet.").max(160), mode: z.enum(["visio", "telephone", "presentiel"]), message: z.string().trim().max(1000) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { message: p.error.issues[0]!.message };
  if (!(await rateLimit(`appt:${u.id}`, 10, 86400))) return { message: "Vous avez atteint la limite de demandes pour aujourd'hui." };
  if (!(await requestAppointment(u.id, p.data.dossierId, p.data))) return { message: "Dossier introuvable." };
  revalidatePath("/espace");
  return { ok: true, message: "Demande enregistrée. Nous vous proposerons une date." };
}
export async function cancelAppointment(form: FormData) { const u = await requireUser(); await cancelOwnAppointment(u.id, id.parse(form.get("id"))); revalidatePath("/espace"); }
export async function publicationConsent(form: FormData) { const u = await requireUser(); await setPublicationConsent(u.id, id.parse(form.get("id")), form.get("consent") === "yes"); revalidatePath("/espace"); revalidatePath("/resultats"); }
