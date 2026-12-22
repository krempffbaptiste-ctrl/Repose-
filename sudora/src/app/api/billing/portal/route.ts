import { z } from "zod";
import { siteUrl } from "@/server/env";
import { body, HttpError, json, route } from "@/server/http";
import { must, requireUser } from "@/server/supabase";
import { stripe } from "@/server/billing";
/** Portail Stripe : carte, factures et résiliation en libre-service. */
export const POST = route(async (req) => {
  await body(req, z.object({})); const { user, db } = await requireUser();
  const s = must(await db.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle()) as { stripe_customer_id: string | null } | null;
  if (!s?.stripe_customer_id) throw new HttpError(404, "Aucun abonnement à gérer.");
  return json({ url: (await stripe().billingPortal.sessions.create({ customer: s.stripe_customer_id, return_url: `${siteUrl()}/espace-membre/abonnement`, locale: "fr" })).url });
});
