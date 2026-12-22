import { randomBytes } from "node:crypto";
import { z } from "zod";
import { siteUrl } from "@/server/env";
import { body, HttpError, json, route } from "@/server/http";
import { must, service, session } from "@/server/supabase";
import { ACCOUNTS } from "@/club/config";
export const POST = route(async (req) => {
  if (!ACCOUNTS) throw new HttpError(404, "Espace fermé."); const d = await body(req, z.object({ email: z.email().max(200), code: z.string().regex(/^\d{6,10}$/) })), admin = service(), email = d.email.toLowerCase();
  if (!must(await admin.rpc("agency_code_attempt", { p_email: email }))) throw new HttpError(429, "Trop d’essais. Réessayez dans une heure.");
  const db = await session(), { data, error } = await db.auth.verifyOtp({ email, token: d.code, type: "email" }); if (error || !data.user) throw new HttpError(401, "Code incorrect ou expiré.");
  // Première connexion : un mot de passe ou une session créés avant la vérification de l’adresse sont neutralisés, avant toute liaison.
  // Le changement ferme toutes les sessions ; on en ouvre donc une nouvelle, sans repasser par l’e-mail.
  if (!data.user.app_metadata.agency) {
    const r = await admin.auth.admin.updateUserById(data.user.id, { password: randomBytes(32).toString("base64url"), app_metadata: { agency: true } }); if (r.error) throw r.error;
    const l = await admin.auth.admin.generateLink({ type: "magiclink", email }); if (l.error) throw l.error;
    const v = await db.auth.verifyOtp({ token_hash: l.data.properties.hashed_token, type: "email" }); if (v.error) throw v.error;
  }
  must(await admin.rpc("agency_link", { p_user: data.user.id }));
  return json({ ok: true });
});
export const DELETE = route(async (req) => { if (req.headers.get("origin") !== new URL(siteUrl()).origin) throw new HttpError(403, "Origine refusée."); await (await session()).auth.signOut({ scope: "local" }); return json({ ok: true }); });
