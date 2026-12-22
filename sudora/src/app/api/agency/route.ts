import { after } from "next/server";
import { sendEmail } from "@/server/email";
import { siteUrl } from "@/server/env";
import { Command, load, perform, who } from "@/server/agency";
import { body, HttpError, json, route } from "@/server/http";
import { requireUser } from "@/server/supabase";
import { ACCOUNTS } from "@/club/config";
const open = () => { if (!ACCOUNTS) throw new HttpError(404, "Espace fermé."); };
export const GET = route(async () => {
  open(); let s; try { s = await requireUser(); } catch (e) { if (e instanceof HttpError && e.status === 401) return json({ state: null }); throw e; } // simple visiteur
  return json({ state: await load(s.db, await who(s.db)) });
});
export const POST = route(async (req) => {
  open(); const [name, args] = await body(req, Command, 1_800_000), { db } = await requireUser(), me = await who(db), r = await perform(db, me, name, args);
  if (r.mail) { const m = r.mail; after(() => sendEmail(m.to, `SUDORA : ${m.subject}`, `Bonjour,\n\n${m.subject}. Ouvrez votre espace pour en savoir plus :\n${siteUrl()}${m.path}\n\nSUDORA Business Services`)); }
  return json({ why: r.why, id: r.id, state: r.why ? undefined : await load(db, me) });
});
