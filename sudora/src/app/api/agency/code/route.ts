import { after } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/server/email";
import { need } from "@/server/env";
import { body, HttpError, json, route } from "@/server/http";
import { must, service } from "@/server/supabase";
import { ACCOUNTS } from "@/club/config";
/** La réponse est la même que l’adresse soit connue ou non, et part avant tout envoi. */
export const POST = route(async (req) => {
  if (!ACCOUNTS) throw new HttpError(404, "Espace fermé."); const { email } = await body(req, z.object({ email: z.email().max(200) })), db = service(); need("RESEND_API_KEY"); need("EMAIL_FROM");
  after(async () => {
    try {
      if (!must(await db.rpc("agency_code_allowed", { p_email: email }))) return;
      const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email: email.toLowerCase() }); if (error) throw error;
      await sendEmail(email, "SUDORA : votre code de connexion", `Bonjour,\n\nVotre code de connexion : ${data.properties.email_otp}\n\nIl sert une seule fois. Ne le communiquez à personne : l’équipe SUDORA ne vous le demandera jamais. Si vous n’avez rien demandé, ignorez ce message.\n\nSUDORA Business Services`);
    } catch (e) { console.error("Code non envoyé", e instanceof Error ? e.message : ""); }
  });
  return json({ ok: true });
});
