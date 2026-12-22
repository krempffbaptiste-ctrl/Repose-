"use server";
import { applicationSchema, contactSchema, fieldErrors, type FormState } from "@/lib/validation";
import { clientIp, rateLimit } from "@/server/guard";
import { createDossier, createMessage } from "@/server/public";

const DOWN = "L'enregistrement a échoué de notre côté. Vos réponses sont toujours dans le formulaire : réessayez dans quelques minutes.";
function read(form: FormData, multi: string[] = []) {
  const v: Record<string, string | string[]> = {};
  for (const k of new Set(form.keys())) if (!k.startsWith("$") && k !== "website") v[k] = multi.includes(k) ? form.getAll(k).map(String) : String(form.get(k));
  return v;
}
async function submit(form: FormData, values: FormState["values"], save: () => Promise<string | void>): Promise<FormState> {
  if (form.get("website")) return { ok: true }; // robot : réponse neutre, rien n'est enregistré
  try {
    if (!(await rateLimit(`form:${await clientIp()}`, 5, 3600))) return { message: "Trop d'envois depuis cette connexion. Réessayez dans une heure.", values };
    return { ok: true, ref: (await save()) ?? undefined };
  } catch (e) { console.error("formulaire", e); return { message: DOWN, values }; }
}
export async function apply(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form, ["support"]);
  const p = applicationSchema.safeParse(values);
  if (!p.success) return { message: "Quelques champs sont à corriger avant l'envoi.", errors: fieldErrors(p.error), values };
  return submit(form, values, () => createDossier(p.data));
}
export async function contact(_: FormState, form: FormData): Promise<FormState> {
  const values = read(form);
  const p = contactSchema.safeParse(values);
  if (!p.success) return { message: "Quelques champs sont à corriger avant l'envoi.", errors: fieldErrors(p.error), values };
  return submit(form, values, () => createMessage(p.data));
}
