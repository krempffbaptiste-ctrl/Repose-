import "server-only";
import Stripe from "stripe";
import { env, integrations } from "../env";

export type CheckoutInput = {
  paymentId: string;
  idempotencyKey: string;
  amountCents: number;
  currency: string;
  description: string;
  customerEmail: string;
  successPath: string;
  cancelPath: string;
  /** Checkout must not be payable after this time (Stripe: between 30 min and 24 h from now). */
  expiresAt: Date;
};
export type CheckoutResult = { provider: "sandbox" | "stripe"; providerRef: string; redirectUrl: string };

export interface PaymentProvider {
  readonly name: "sandbox" | "stripe";
  readonly simulated: boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  refund(providerRef: string, amountCents: number, idempotencyKey: string): Promise<{ providerRef: string; ok: boolean }>;
}

/** Sandbox: no money moves. Confirmation happens on a server-rendered simulation page. */
class SandboxProvider implements PaymentProvider {
  readonly name = "sandbox" as const;
  readonly simulated = true;
  async createCheckout(i: CheckoutInput): Promise<CheckoutResult> {
    return { provider: "sandbox", providerRef: `sbx_${i.paymentId}`, redirectUrl: `/checkout/sandbox/${i.paymentId}` };
  }
  async refund(providerRef: string, _amount: number, key: string) {
    return { providerRef: `sbx_re_${key.slice(0, 24)}_${providerRef.slice(-6)}`, ok: true };
  }
}

/** Stripe Checkout. Payment is confirmed ONLY by the signed webhook (checkout.session.completed). */
class StripeProvider implements PaymentProvider {
  readonly name = "stripe" as const;
  readonly simulated = false;
  private stripe = new Stripe(env.STRIPE_SECRET_KEY!);
  async createCheckout(i: CheckoutInput): Promise<CheckoutResult> {
    const session = await this.stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: i.customerEmail,
        line_items: [{ quantity: 1, price_data: { currency: i.currency.toLowerCase(), unit_amount: i.amountCents, product_data: { name: i.description } } }],
        metadata: { payment_id: i.paymentId },
        payment_intent_data: { metadata: { payment_id: i.paymentId } },
        success_url: `${env.APP_URL}${i.successPath}`,
        cancel_url: `${env.APP_URL}${i.cancelPath}`,
        expires_at: Math.floor(Math.min(i.expiresAt.getTime(), Date.now() + 23.5 * 3600_000) / 1000),
      },
      { idempotencyKey: i.idempotencyKey },
    );
    return { provider: "stripe", providerRef: session.id, redirectUrl: session.url! };
  }
  async refund(providerRef: string, amountCents: number, key: string) {
    const session = await this.stripe.checkout.sessions.retrieve(providerRef);
    const pi = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
    if (!pi) return { providerRef: "", ok: false };
    const r = await this.stripe.refunds.create({ payment_intent: pi, amount: amountCents }, { idempotencyKey: key });
    return { providerRef: r.id, ok: r.status === "succeeded" || r.status === "pending" };
  }
  verifyWebhook(rawBody: string, signature: string) {
    return this.stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET!);
  }
}

let provider: PaymentProvider | null = null;
export function paymentProvider(): PaymentProvider {
  if (!provider && !integrations.stripe && env.ALLOW_SANDBOX_PAYMENTS !== "true") {
    // Never silently "accept" simulated payments on a production deployment.
    throw new Error("Payments are not configured: set STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET, or ALLOW_SANDBOX_PAYMENTS=true for a demo deployment.");
  }
  provider ??= integrations.stripe ? new StripeProvider() : new SandboxProvider();
  return provider;
}
export function stripeProvider(): StripeProvider | null {
  const p = paymentProvider();
  return p instanceof StripeProvider ? p : null;
}
