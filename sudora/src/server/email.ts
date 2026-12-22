import "server-only";
import { need } from "./env";
/** Envoi par Resend, en texte brut : aucune saisie d’utilisateur n’est interprétée comme du HTML. Un échec n’annule pas la demande enregistrée. */
export async function sendEmail(to: string, subject: string, text: string) {
  try {
    const r = await fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}/emails`, { method: "POST", headers: { authorization: `Bearer ${need("RESEND_API_KEY")}`, "content-type": "application/json" }, body: JSON.stringify({ from: need("EMAIL_FROM"), to: [to], subject: subject.replace(/[\r\n]+/g, " ").slice(0, 150), text }), signal: AbortSignal.timeout(8000) });
    if (!r.ok) console.error("Resend", r.status);
  } catch (e) { console.error("E-mail non envoyé", e instanceof Error ? e.message : ""); }
}
