import { z } from "zod";
import { DEPTS } from "@/club/agency/labels";
import { body, json, route } from "@/server/http";
import { sendEmail } from "@/server/email";
import { must, service } from "@/server/supabase";
const t = (n: number) => z.string().trim().max(n);
const Request = z.object({ dept: z.enum(DEPTS.map((d) => d.id) as [string, ...string[]]), title: t(140).min(5), problem: t(3000).min(20), goal: t(600), budgetCents: z.number().int().min(0).max(1_000_000_000), deadline: z.union([z.literal(""), z.iso.date()]), company: t(160).min(2), siren: z.union([z.literal(""), z.string().regex(/^\d{9}$/)]), sector: t(120), city: t(120), country: t(80), name: t(120).min(3), role: t(120), email: z.email().max(200), phone: t(40), consent: z.literal(true) });
/** Dépôt public : toujours une nouvelle fiche. Rapprocher deux fiches est une décision de l’équipe. */
export const POST = route(async (req) => {
  const d = await body(req, Request);
  must(await service().rpc("submit_service_request", { p: { ...d, email: d.email.toLowerCase(), deadline: d.deadline || null } }));
  if (process.env.ADMIN_EMAIL) await sendEmail(process.env.ADMIN_EMAIL, `Demande de service : ${d.title}`, `${d.company}, ${d.name}, ${d.email}\n\n${d.problem}`);
  return json({ ok: true });
});
