import type Stripe from "stripe";
import { need } from "@/server/env";
import { HttpError, json, route } from "@/server/http";
import { handleEvent, stripe } from "@/server/billing";
import { must, service } from "@/server/supabase";
/** Seule source de vérité pour les paiements. Signature vérifiée sur le corps brut. */
export const POST = route(async (req) => {
  const secret = need("STRIPE_WEBHOOK_SECRET"), api = stripe(), sig = req.headers.get("stripe-signature"); let e: Stripe.Event;
  try { if (!sig) throw new Error(); e = await api.webhooks.constructEventAsync(await req.text(), sig, secret); } catch { throw new HttpError(400, "Signature invalide."); }
  const db = service(); if (must(await db.from("stripe_events").select("id").eq("id", e.id).maybeSingle())) return json({ received: true, duplicate: true });
  // Le traitement est rejouable ; l’événement n’est marqué reçu qu’après succès, sinon Stripe le renvoie.
  await handleEvent(api, e); must(await db.from("stripe_events").upsert({ id: e.id, type: e.type })); return json({ received: true });
});
