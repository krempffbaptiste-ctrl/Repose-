import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { sql } from "@/server/db";
import { confirmPayment, failPayment } from "@/server/payments";
import { paymentProvider } from "@/server/adapters/payments";
import { Alert, Card, Container } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatMoney } from "@/lib/utils";

type P = { id: string; user_id: string; amount_cents: number; currency: string; status: string; purpose: string; booking_id: string | null; order_id: string | null; provider: string };

async function load(paymentId: string, userId: string) {
  if (!/^[0-9a-f-]{36}$/.test(paymentId)) return null;
  const [p] = await sql<P[]>`select id, user_id, amount_cents, currency, status, purpose, booking_id, order_id, provider from payments where id = ${paymentId}`;
  return p && p.user_id === userId && p.provider === "sandbox" ? p : null;
}
function successPath(p: P) {
  return p.purpose === "booking" ? `/account/bookings/${p.booking_id}?paid=1` : p.purpose === "order" ? `/food/orders/${p.order_id}?paid=1` : p.purpose === "subscription" ? "/account/subscription?paid=1" : "/account/rewards?gift=1";
}

/** Simulated payment provider page. Only active when the sandbox provider is in use. */
export default async function SandboxCheckout({ params, searchParams }: { params: Promise<{ paymentId: string }>; searchParams: Promise<{ failed?: string }> }) {
  const { paymentId } = await params;
  const { failed } = await searchParams;
  const { t, locale } = await getI18n();
  const user = await requireUser(`/checkout/sandbox/${paymentId}`);
  const p = await load(paymentId, user.id);
  if (!p || !paymentProvider().simulated) return <Container className="py-16"><Alert tone="danger">{t("booking.sandbox.notYours")}</Alert></Container>;
  if (p.status === "succeeded") redirect(successPath(p));

  async function succeed() {
    "use server";
    const u = await requireUser();
    const pay = await load(paymentId, u.id);
    if (!pay) redirect("/account");
    // a cancelled/superseded checkout can no longer be paid (a real provider would refuse it too)
    if (!["requires_payment", "failed"].includes(pay.status)) redirect(successPath(pay).replace(/[?&](paid|gift)=1$/, ""));
    await confirmPayment(pay.id); // server-side confirmation, same path as a verified webhook
    redirect(successPath(pay));
  }
  async function fail() {
    "use server";
    const u = await requireUser();
    const pay = await load(paymentId, u.id);
    if (pay) await failPayment(pay.id, "sandbox_simulated_decline");
    redirect(`/checkout/sandbox/${paymentId}?failed=1`);
  }

  return (
    <Container className="flex justify-center py-16">
      <Card className="w-full max-w-md p-8">
        <SimulationBadge label={t("common.simulation.payment")} />
        <h1 className="mt-4 font-display text-3xl">{t("booking.sandbox.title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("booking.sandbox.text")}</p>
        {failed && <div className="mt-4"><Alert tone="danger">{t("booking.sandbox.failed")}</Alert></div>}
        <p className="mt-6 text-sm text-muted">{t("booking.sandbox.amount")}</p>
        <p className="font-display text-4xl">{formatMoney(p.amount_cents, p.currency, locale)}</p>
        <div className="mt-8 space-y-2">
          <form action={succeed}><Button type="submit" size="lg" className="w-full">{t("booking.sandbox.succeed")}</Button></form>
          <form action={fail}><Button type="submit" variant="secondary" className="w-full">{t("booking.sandbox.fail")}</Button></form>
        </div>
      </Card>
    </Container>
  );
}
