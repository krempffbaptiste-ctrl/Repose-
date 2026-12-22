import "server-only";
import Stripe from "stripe";
import { need } from "./env";
import { must, service } from "./supabase";
import { toStatus } from "./trial";
export const stripe = () => new Stripe(need("STRIPE_SECRET_KEY"));
const idOf = (x: string | { id: string } | null | undefined) => typeof x === "string" ? x : x?.id ?? null;

/** Recopie l’état faisant foi chez Stripe : l’ordre d’arrivée des webhooks n’a donc pas d’importance. */
export async function syncSubscription(api: Stripe, id: string) {
  const s = await api.subscriptions.retrieve(id); const end = s.items.data[0]?.current_period_end; const db = service();
  must(await db.from("subscriptions").update({ status: toStatus(s.status), stripe_subscription_id: s.id, trial_used: true, trial_end: s.trial_end ? new Date(s.trial_end * 1000).toISOString() : null, current_period_end: end ? new Date(end * 1000).toISOString() : null, cancel_at_period_end: s.cancel_at_period_end || !!s.cancel_at, canceled_at: s.ended_at ? new Date(s.ended_at * 1000).toISOString() : null, updated_at: new Date().toISOString() }).eq("stripe_customer_id", idOf(s.customer)!));
}
export async function recordInvoice(inv: Stripe.Invoice, status: "paid" | "failed") {
  if (!inv.id || (status === "paid" && inv.amount_paid === 0)) return; const db = service();
  const owner = must(await db.from("subscriptions").select("user_id").eq("stripe_customer_id", idOf(inv.customer)!).maybeSingle()) as { user_id: string } | null; if (!owner) return;
  const old = must(await db.from("payments").select("status").eq("stripe_invoice_id", inv.id).maybeSingle()) as { status: string } | null;
  if (old && (old.status === "refunded" || (old.status === "paid" && status === "failed"))) return; // un échec tardif n’efface pas un paiement
  must(await db.from("payments").upsert({ user_id: owner.user_id, stripe_invoice_id: inv.id, amount_cents: status === "paid" ? inv.amount_paid : inv.amount_due, currency: inv.currency.toUpperCase(), status, hosted_invoice_url: inv.hosted_invoice_url ?? null }, { onConflict: "stripe_invoice_id" }));
  if (status === "failed") must(await db.from("notifications").insert({ user_id: owner.user_id, title: "Paiement refusé", body: "Mettez à jour votre carte depuis Mon abonnement." }));
}
export async function handleEvent(api: Stripe, e: Stripe.Event) {
  switch (e.type) {
    case "checkout.session.completed": { const id = idOf(e.data.object.subscription); if (id) await syncSubscription(api, id); return; }
    case "customer.subscription.created": case "customer.subscription.updated": case "customer.subscription.deleted": return syncSubscription(api, e.data.object.id);
    case "invoice.paid": return recordInvoice(e.data.object, "paid");
    case "invoice.payment_failed": return recordInvoice(e.data.object, "failed");
  }
}
