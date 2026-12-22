import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { TotalsTable } from "@/components/connect/totals";
import { ORDER_TRANSITIONS } from "@/lib/connect";
import { formatDateTime } from "@/lib/utils";
import { hasPerm, requireUser } from "@/server/auth";
import { getOrder } from "@/server/connect/orders";
import { AddressDetails } from "../../address";
import { orderAction, refundAction, transferAction } from "../../actions";

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.orders";
  const [r, canRefund] = await Promise.all([getOrder(u.id, id), hasPerm(u.id, "finance.refund")]);
  if (!r) notFound();
  const { order: o, lines, events, invoices } = r;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="font-display text-3xl">{o.reference}</h1><p className="text-muted">{o.customer_name} · {formatDateTime(o.created_at, locale)}{o.quote_reference && ` · ${o.quote_reference}`}</p></div><div className="flex gap-2">{o.is_demo && <Badge tone="warning">{t("connectAdmin.demo")}</Badge>}<Badge>{t(`connect.space.orderStatus.${o.status}`)}</Badge><Badge tone={o.payment_status === "paid" ? "success" : "neutral"}>{t(`connect.space.paymentStatus.${o.payment_status}`)}</Badge></div></div>
      <Card className="mt-6 p-5"><TotalsTable t={t} locale={locale} lines={lines} currency={o.currency} rental={o.acquisition === "rental"} vatRate={o.vat_rate} subtotal={o.subtotal_cents} shipping={o.shipping_cents} /></Card>
      <div className="mt-6 grid gap-6 lg:grid-cols-3 text-sm">
        <Card className="p-5"><h2 className="mb-2 font-semibold">{t("connectAdmin.quotes.contact")}</h2><p>{o.contact_name}</p><p><a className="underline" href={`mailto:${o.email}`}>{o.email}</a></p><p>{o.phone}</p><p>{o.vat_number}</p></Card>
        <Card className="p-5"><h2 className="mb-2 font-semibold">{t("connect.space.orders.billTo")}</h2><AddressDetails a={o.billing} t={t} /></Card>
        <Card className="p-5"><h2 className="mb-2 font-semibold">{t("connect.space.orders.deliverTo")}</h2><AddressDetails a={o.delivery} t={t} /></Card>
      </div>
      <Card className="mt-6 p-5"><h2 className="mb-4 font-display text-xl">{t(`${k}.update`)}</h2>
        <ActionForm key={`${o.status}-${events.length}`} action={orderAction} className="space-y-4"><input type="hidden" name="id" value={o.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t(`${k}.status`)} htmlFor="status"><Select id="status" name="status"><option value="">{t(`${k}.keep`)}</option>{ORDER_TRANSITIONS[o.status].filter((s) => s !== "cancelled" || o.payment_status !== "paid").map((s) => <option key={s} value={s}>{t(`connect.space.orderStatus.${s}`)}</option>)}</Select></Field>
            <Field label={t(`${k}.planned`)} htmlFor="planned"><Input id="planned" name="planned" type="date" defaultValue={o.planned_delivery ?? ""} /></Field>
            <Field label={t(`${k}.carrier`)} htmlFor="carrier"><Input id="carrier" name="carrier" maxLength={120} defaultValue={o.carrier ?? ""} /></Field>
            <Field label={t(`${k}.tracking`)} htmlFor="tracking"><Input id="tracking" name="tracking" maxLength={120} defaultValue={o.tracking_number ?? ""} /></Field></div>
          <Field label={t(`${k}.note`)} htmlFor="note"><Textarea id="note" name="note" maxLength={500} /></Field><SubmitButton>{t("connectAdmin.save")}</SubmitButton></ActionForm></Card>
      {o.payment_method === "bank_transfer" && o.payment_status === "awaiting" && o.status !== "cancelled" && <Card className="mt-6 p-5"><h2 className="font-display text-xl">{t(`${k}.transfer`)}</h2><p className="mb-4 mt-1 text-sm text-muted">{t(`${k}.transferText`)}</p>
        <ActionForm action={transferAction} className="max-w-md space-y-4"><input type="hidden" name="id" value={o.id} /><Field label={t(`${k}.bankRef`)} htmlFor="bankRef"><Input id="bankRef" name="bankRef" required minLength={2} maxLength={120} /></Field><SubmitButton>{t(`${k}.confirmTransfer`)}</SubmitButton></ActionForm></Card>}
      {canRefund && o.payment_method === "card" && o.payment_status === "paid" && <Card className="mt-6 p-5"><h2 className="font-display text-xl">{t(`${k}.refund`)}</h2><p className="mb-4 mt-1 text-sm text-muted">{t(`${k}.refundText`)}</p>
        <ActionForm action={refundAction} className="max-w-md space-y-4"><input type="hidden" name="id" value={o.id} /><Field label={t(`${k}.reason`)} htmlFor="reason"><Input id="reason" name="reason" required minLength={3} maxLength={300} /></Field><SubmitButton variant="danger">{t(`${k}.refund`)}</SubmitButton></ActionForm></Card>}
      {invoices.length > 0 && <section className="mt-6"><h2 className="font-semibold">{t(`${k}.invoices`)}</h2><ul className="mt-2 text-sm">{invoices.map((i) => <li key={i.id}><Link href={`/account/invoices/${i.id}`} className="underline">{t(`connect.space.invoices.kind.${i.kind}`)} {i.number}</Link></li>)}</ul></section>}
      <ol className="mt-6 space-y-1 text-sm text-muted">{events.map((e, i) => <li key={i}>{formatDateTime(e.created_at, locale)} — {t(`connect.space.orderStatus.${e.status}`)}{e.note && ` : ${e.note}`}</li>)}</ol>
    </>
  );
}
