import { z } from "zod";
import { body, HttpError, json, route } from "@/server/http";
import { must, requireAdmin, service } from "@/server/supabase";
import { stripe } from "@/server/billing";
/** Remboursement intégral d’une facture, réservé aux administrateurs et journalisé. */
export const POST = route(async (req) => {
  const { paymentId } = await body(req, z.object({ paymentId: z.uuid() })); const { user } = await requireAdmin(); const db = service(), api = stripe();
  const p = must(await db.from("payments").select("id, stripe_invoice_id, amount_cents, status").eq("id", paymentId).maybeSingle()) as { id: string; stripe_invoice_id: string; amount_cents: number; status: string } | null;
  if (!p) throw new HttpError(404, "Facture introuvable."); if (p.status !== "paid") throw new HttpError(409, "Cette facture n’est pas remboursable.");
  const intent = (await api.invoicePayments.list({ invoice: p.stripe_invoice_id, status: "paid", limit: 1 })).data[0]?.payment.payment_intent; if (!intent) throw new HttpError(409, "Aucun paiement à rembourser.");
  await api.refunds.create({ payment_intent: typeof intent === "string" ? intent : intent.id }, { idempotencyKey: `refund-${p.id}` });
  must(await db.from("payments").update({ status: "refunded", refunded_cents: p.amount_cents }).eq("id", p.id)); must(await db.from("audit_logs").insert({ actor_id: user.id, action: "payment.refund", target: p.id })); return json({ ok: true });
});
