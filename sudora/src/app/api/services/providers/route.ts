import { z } from "zod";
import { DEPTS } from "@/club/agency/labels";
import { body, json, route } from "@/server/http";
import { sendEmail } from "@/server/email";
import { service } from "@/server/supabase";
const t = (n: number) => z.string().trim().max(n);
const Provider = z.object({ name: t(160).min(2), contact: t(120).min(3), email: z.email().max(200), phone: t(40), siren: t(40), city: t(120), country: t(80), pitch: t(1200).min(20), depts: z.array(z.enum(DEPTS.map((d) => d.id) as [string, ...string[]])).min(1).max(4), consent: z.literal(true) });
export const POST = route(async (req) => {
  const d = await body(req, Provider);
  const { error } = await service().from("agency_providers").insert({ name: d.name, contact_name: d.contact, email: d.email.toLowerCase(), phone: d.phone, registration: d.siren, city: d.city, country: d.country, pitch: d.pitch, depts: d.depts, consent_at: new Date().toISOString() });
  // Doublon : même réponse, pour ne pas révéler qu’une adresse est connue.
  if (error && error.code !== "23505") throw new Error(error.message);
  if (!error && process.env.ADMIN_EMAIL) await sendEmail(process.env.ADMIN_EMAIL, `Candidature prestataire : ${d.name}`, `${d.contact}, ${d.email}\n\n${d.pitch}`);
  return json({ ok: true });
});
