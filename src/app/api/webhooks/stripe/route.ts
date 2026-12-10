import { sql } from "@/server/db";
import { stripeProvider } from "@/server/adapters/payments";
import { confirmPayment, failPayment } from "@/server/payments";

/**
 * Stripe webhook. Signature verified with STRIPE_WEBHOOK_SECRET (constructEvent on the raw body).
 * Idempotent: each event id is stored once in webhook_events; replays are acknowledged without effect.
 * Amount and currency are re-checked against our payment row before confirming.
 */
export async function POST(req: Request) {
  const stripe = stripeProvider();
  if (!stripe) return Response.json({ error: "stripe_not_configured" }, { status: 503 });
  const sig = req.headers.get("stripe-signature");
  const raw = await req.text();
  if (!sig) return Response.json({ error: "missing_signature" }, { status: 400 });
  let event;
  try { event = stripe.verifyWebhook(raw, sig); } catch { return Response.json({ error: "invalid_signature" }, { status: 400 }); }

  const inserted = await sql`insert into webhook_events (id, provider, type, payload) values (${event.id}, 'stripe', ${event.type}, ${sql.json(JSON.parse(raw))}) on conflict (id) do nothing returning id`;
  if (!inserted.length) {
    const [prev] = await sql<{ processed_at: Date | null }[]>`select processed_at from webhook_events where id = ${event.id}`;
    if (prev?.processed_at) return Response.json({ received: true, duplicate: true });
  }

  const obj = event.data.object as { id: string; metadata?: Record<string, string>; amount_total?: number | null; currency?: string | null; payment_status?: string };
  const paymentId = obj.metadata?.payment_id;
  if (paymentId && /^[0-9a-f-]{36}$/i.test(paymentId)) {
    const [p] = await sql<{ amount_cents: number; currency: string; provider_ref: string | null }[]>`select amount_cents, currency, provider_ref from payments where id = ${paymentId}`;
    if (p) {
      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        const matches = obj.amount_total === p.amount_cents && obj.currency?.toUpperCase() === p.currency && (!p.provider_ref || p.provider_ref === obj.id);
        if (obj.payment_status === "paid" && matches) await confirmPayment(paymentId);
        else if (!matches) console.error("stripe webhook amount/currency mismatch", { paymentId, event: event.id });
      } else if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
        await failPayment(paymentId, event.type);
      }
    }
  }
  await sql`update webhook_events set processed_at = now() where id = ${event.id}`;
  return Response.json({ received: true });
}
