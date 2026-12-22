import { z } from "zod";
import { body, json, route } from "@/server/http";
import { sendEmail } from "@/server/email";
import { must, service } from "@/server/supabase";
const t = (n: number) => z.string().trim().min(1).max(n);
const Application = z.object({ name: t(160), kind: t(80), address: t(240), website: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(300)]), contact: t(120), email: z.email().max(200), phone: t(40), proposal: z.string().trim().min(15).max(2000) });
export const POST = route(async (req) => {
  const d = await body(req, Application);
  must(await service().from("crm_contacts").insert({ company: d.name, activity: d.kind, contact_name: d.contact, email: d.email, phone: d.phone, address: d.address, website: d.website || null, proposal: d.proposal, origin: "candidature", stage: "prospect", next_action: "Répondre à la candidature", next_action_on: new Date().toISOString().slice(0, 10) }));
  if (process.env.ADMIN_EMAIL) await sendEmail(process.env.ADMIN_EMAIL, `Candidature partenaire : ${d.name}`, `${d.name} (${d.kind})\n${d.address}\n${d.contact}, ${d.email}, ${d.phone}\n\n${d.proposal}`);
  return json({ ok: true });
});
