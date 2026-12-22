import { z } from "zod";
import { siteUrl } from "@/server/env";
import { body, HttpError, json, route } from "@/server/http";
import { must, requireUser, service } from "@/server/supabase";
import { stripe } from "@/server/billing";
import { trialEnd } from "@/server/trial";
const Input = z.object({ promo: z.string().trim().toUpperCase().max(20).optional(), acceptedTerms: z.literal(true) });
/** Ouvre une session Stripe Checkout. Le prix vient de la base ; le navigateur n’envoie jamais de montant. */
export const POST = route(async (req) => {
  const input = await body(req, Input); const { user } = await requireUser(); const db = service(), api = stripe();
  const plan = must(await db.from("membership_plans").select("*").eq("id", "membership").eq("active", true).single()) as { stripe_price_id: string | null; trial_months: number };
  if (!plan.stripe_price_id) throw new HttpError(503, "Les adhésions ne sont pas encore ouvertes.");
  const old = must(await db.from("subscriptions").select("status, stripe_customer_id, trial_used").eq("user_id", user.id).maybeSingle()) as { status: string; stripe_customer_id: string | null; trial_used: boolean } | null;
  if (old && ["trialing", "active", "past_due"].includes(old.status)) throw new HttpError(409, "Un abonnement est déjà en cours.");
  let coupon: string | undefined;
  if (input.promo) { const p = must(await db.from("promo_codes").select("stripe_coupon_id").eq("code", input.promo).eq("active", true).maybeSingle()) as { stripe_coupon_id: string | null } | null; if (!p?.stripe_coupon_id) throw new HttpError(422, "Ce code n’est pas valable."); coupon = p.stripe_coupon_id; }
  let customer = old?.stripe_customer_id;
  if (!customer) { customer = (await api.customers.create({ email: user.email, metadata: { user_id: user.id } }, { idempotencyKey: `customer-${user.id}` })).id; must(await db.from("subscriptions").upsert({ user_id: user.id, plan_id: "membership", stripe_customer_id: customer })); }
  must(await db.from("consents").insert({ user_id: user.id, document: "cgv", version: "projet-1" }));
  const session = await api.checkout.sessions.create({ mode: "subscription", customer, line_items: [{ price: plan.stripe_price_id, quantity: 1 }], payment_method_collection: "always", locale: "fr",
    ...(coupon ? { discounts: [{ coupon }] } : {}), ...(old?.trial_used ? {} : { subscription_data: { trial_end: Math.floor(trialEnd(new Date(), plan.trial_months).getTime() / 1000) } }),
    success_url: `${siteUrl()}/espace-membre/abonnement`, cancel_url: `${siteUrl()}/tarifs` });
  return json({ url: session.url });
});
