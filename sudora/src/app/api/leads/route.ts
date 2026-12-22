import { z } from "zod";
import { body, HttpError, json, route } from "@/server/http";
import { sendEmail } from "@/server/email";
import { service } from "@/server/supabase";
const Lead = z.object({ kind: z.enum(["preinscription", "newsletter", "ambassadeur"]), email: z.email().max(200), firstName: z.string().trim().max(80), cityId: z.string().max(40), note: z.string().trim().max(600), consent: z.literal(true) });
export const POST = route(async (req) => {
  const d = await body(req, Lead); const { error } = await service().from("leads").insert({ kind: d.kind, email: d.email.toLowerCase(), first_name: d.firstName, city_id: d.cityId, note: d.note, consent_at: new Date().toISOString() });
  if (error && error.code !== "23505") { if (error.code === "23503") throw new HttpError(422, "Cette ville est inconnue."); throw new Error(error.message); }
  // Un doublon reçoit la même réponse, sans nouvel e-mail : la présence d’une adresse n’est pas révélée.
  if (!error) await sendEmail(d.email, "SUDORA : votre demande est enregistrée", "Bonjour,\n\nVotre demande est bien enregistrée. Nous vous écrirons à l’ouverture.\n\nPour retirer votre accord, répondez à ce message.\n\nSUDORA");
  return json({ ok: true });
});
