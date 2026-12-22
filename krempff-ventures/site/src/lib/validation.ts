import { z } from "zod";
import { MATURITY, PROGRAM_INTEREST, SECTORS } from "./labels";
import { serviceGroups } from "@/content/services";

export const SERVICE_NAMES = serviceGroups.flatMap((g) => g.services.map((s) => s.name));
const keys = <T extends object>(o: T) => Object.keys(o) as [Extract<keyof T, string>, ...Extract<keyof T, string>[]];
const text = (min: number, max: number, msg = "Ce champ est obligatoire.") =>
  z.string({ error: msg }).trim().min(min, min > 1 ? `Quelques mots de plus : ${min} caractères au minimum.` : msg).max(max, `${max} caractères au maximum.`);
const email = z.string({ error: "Indiquez votre adresse e-mail." }).trim().toLowerCase().max(200).pipe(z.email("Cette adresse e-mail semble incomplète."));
const consent = z.literal("on", { error: "Votre accord est nécessaire pour traiter votre demande." });

export const applicationSchema = z.object({
  firstName: text(1, 80), lastName: text(1, 80), email,
  phone: z.string().trim().max(30).regex(/^[0-9+().\s-]*$/, "Utilisez uniquement des chiffres et le signe +.").optional().default(""),
  location: z.string().trim().max(120).optional().default(""),
  projectName: text(1, 120), pitch: text(40, 3000),
  sector: z.enum(SECTORS, { error: "Choisissez un secteur." }),
  maturity: z.enum(keys(MATURITY), { error: "Choisissez le stade du projet." }),
  goals: text(20, 2000), difficulties: text(20, 2000),
  support: z.array(z.enum(SERVICE_NAMES as [string, ...string[]])).max(SERVICE_NAMES.length).default([]),
  programInterest: z.enum(keys(PROGRAM_INTEREST), { error: "Choisissez une réponse." }),
  consent,
});
export const contactSchema = z.object({ name: text(1, 120), email, subject: text(1, 160), body: text(10, 4000), consent });
export const passwordSchema = z.string().min(12, "12 caractères au minimum.").max(200);

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string | string[]>; ref?: string };
export function fieldErrors(e: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
