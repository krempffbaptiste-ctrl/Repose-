import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { getI18n } from "@/i18n/server";
import type { TFn } from "@/i18n/translate";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Badge } from "@/components/ui/primitives";
import { AutoRefresh } from "@/components/connect/auto-refresh";
import { TotalsTable } from "@/components/connect/totals";
import type { Address, Delivery } from "@/lib/connect";
import { cn, formatDateTime } from "@/lib/utils";
import { integrations } from "@/server/env";
import { getOrder } from "@/server/connect/orders";
import { requireBuyer } from "@/server/connect/session";
import { payOrderAction } from "../../actions";

export const metadata: Metadata = { title: "Commande" };
const FLOW = ["confirmed", "in_preparation", "shipped", "delivered", "installed"] as const;
function Addr({ a, t }: { a: Partial<Address & Delivery>; t: TFn }) {
  return <address className="not-italic text-muted">{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.postalCode} {a.city}<br />{a.country && t(`connect.countries.${a.country}`)}</address>;
}
export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const { user } = await requireBuyer();
  const r = await getOrder(user.id, id);
  if (!r) notFound();
  const { order: o, lines, events, invoices } = r;
  const waiting = o.status === "pending_payment", justPaid = waiting && (await searchParams).paid === "1";
  const steps = (o.status === "pending_payment" || events.some((e) => e.status === "pending_payment") ? ["pending_payment", ...FLOW] : [...FLOW]) as string[];
  const at = steps.indexOf(o.status);
  const day = (d: Date | string) => formatDateTime(typeof d === "string" ? `${d}T12:00:00Z` : d, locale, undefined, { dateStyle: "long" });
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-display text-4xl">{o.reference}</h1><p className="mt-1 text-muted">{day(o.created_at)}{o.quote_reference && <> · <Link href={`/connect/devis/${o.quote_reference}`} className="underline">{t("connect.space.orders.from", { ref: o.quote_reference })}</Link></>}</p></div><Badge tone={o.status === "cancelled" ? "neutral" : waiting ? "warning" : "sage"}>{t(`connect.space.orderStatus.${o.status}`)}</Badge></div>
      {justPaid && <div className="mt-6"><Alert>{t("connect.space.orders.paidWait")}</Alert><AutoRefresh /></div>}
      {o.status !== "cancelled" && <section className="mt-10"><h2 className="font-display text-2xl">{t("connect.space.orders.tracking")}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-flow-col sm:auto-cols-fr">{steps.map((s, i) => {
          const ev = events.find((e) => e.status === s);
          return <li key={s} aria-current={i === at ? "step" : undefined} className={cn("border-t-[3px] pt-2.5 text-sm", i <= at ? "border-accent" : "border-border text-muted")}><span className={cn("flex items-center gap-1.5", i === at && "font-semibold")}>{i < at && <Check className="h-4 w-4 text-accent" aria-hidden />}{t(`connect.space.orderStatus.${s}`)}</span>{ev && i <= at && <span className="text-xs text-muted">{formatDateTime(ev.created_at, locale, undefined, { dateStyle: "medium" })}</span>}</li>;
        })}</ol>
        <dl className="mt-7 grid gap-5 text-sm sm:grid-cols-3"><div><dt className="font-medium">{t("connect.space.orders.planned")}</dt><dd className="text-muted">{o.planned_delivery ? day(o.planned_delivery) : t("connect.space.orders.plannedNone")}</dd></div>{o.carrier && <div><dt className="font-medium">{t("connect.space.orders.carrier")}</dt><dd className="text-muted">{o.carrier}</dd></div>}{o.tracking_number && <div><dt className="font-medium">{t("connect.space.orders.trackingNumber")}</dt><dd className="text-muted">{o.tracking_number}</dd></div>}</dl>
        {events.some((e) => e.note) && <ul className="mt-5 space-y-2 text-sm">{events.filter((e) => e.note).map((e, i) => <li key={i} className="border-l-2 border-sky pl-3"><span className="text-muted">{day(e.created_at)}</span> — {e.note}</li>)}</ul>}
      </section>}
      <section className="mt-12"><TotalsTable t={t} locale={locale} lines={lines} currency={o.currency} rental={o.acquisition === "rental"} vatRate={o.vat_rate} subtotal={o.subtotal_cents} shipping={o.shipping_cents} />{o.acquisition === "rental" && <p className="mt-1 text-right text-xs text-muted">{t("connect.space.orders.firstInstalment")}</p>}</section>
      <div className="mt-12 grid gap-8 text-sm sm:grid-cols-3">
        <section><h2 className="mb-1.5 text-base font-semibold">{t("connect.space.orders.payment")}</h2><p className="text-muted">{t(`connect.space.paymentStatus.${o.payment_status}`)}{o.payment_method === "bank_transfer" && o.payment_status === "awaiting" && <> · {t("connect.space.orders.transfer")}</>}</p>
          {waiting && !justPaid && (integrations.stripe ? <ActionForm action={payOrderAction} className="mt-3"><input type="hidden" name="orderId" value={o.id} /><SubmitButton>{t("connect.space.orders.pay")}</SubmitButton></ActionForm> : <p className="mt-2">{t("connect.space.orders.payOff")}</p>)}
          {invoices.map((i) => <p key={i.id} className="mt-2"><Link href={`/account/invoices/${i.id}`} className="underline">{t(`connect.space.invoices.kind.${i.kind}`)} {i.number}</Link></p>)}</section>
        <section><h2 className="mb-1.5 text-base font-semibold">{t("connect.space.orders.deliverTo")}</h2><Addr a={o.delivery} t={t} /></section>
        <section><h2 className="mb-1.5 text-base font-semibold">{t("connect.space.orders.billTo")}</h2><p>{o.customer_name}</p><Addr a={o.billing} t={t} /></section>
      </div>
    </>
  );
}
