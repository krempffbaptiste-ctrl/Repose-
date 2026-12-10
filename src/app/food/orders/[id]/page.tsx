import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { orderDetail } from "@/server/food";
import { Alert, Badge, Card, Container, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { formatMoney, formatTime, tr } from "@/lib/utils";
import { cancelOrderAction, payOrderAction } from "../../actions";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string; cancelled?: string; error?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const user = await requireUser(`/food/orders/${id}`);
  const { t, locale } = await getI18n();
  const d = await orderDetail(user.id, id);
  if (!d) notFound();
  const { order: o, items, grantId, invoiceId } = d;
  const m = (c: number) => formatMoney(c, o.currency, locale);
  const errKey = sp.error && ["not_cancellable", "invalid_items", "out_of_stock"].includes(sp.error) ? sp.error : "generic";
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader eyebrow={t("food.eyebrow")} title={t("food.orderPage.title", { ref: o.reference })}>
        <Badge tone={o.status === "ready" || o.status === "paid" ? "success" : o.status === "pending_payment" ? "warning" : "neutral"}>{t(`food.orderPage.status.${o.status}`)}</Badge>
      </PageHeader>
      <div className="mb-6 space-y-3">
        {sp.paid && o.status !== "pending_payment" && <Alert tone="success">{t("food.orderPage.paid")}</Alert>}
        {sp.cancelled && <Alert tone="success">{t("food.orderPage.cancelled")}</Alert>}
        {sp.error && <Alert tone="danger">{t(`food.errors.${errKey}`)}</Alert>}
        {o.pickup_after && ["paid", "preparing"].includes(o.status) && <Alert>{t("food.orderPage.pickupAfter", { time: formatTime(o.pickup_after, locale, o.timezone) })}</Alert>}
      </div>
      <div className="flex flex-wrap gap-3">
        {grantId && <Link href={`/access/${grantId}`} className={buttonVariants({ variant: "accent" })}>{t("food.orderPage.pickup")}</Link>}
        {o.status === "pending_payment" && <>
          <form action={payOrderAction}><input type="hidden" name="orderId" value={o.id} /><SubmitButton>{t("food.orderPage.pay", { amount: m(o.total_cents) })}</SubmitButton></form>
          <form action={cancelOrderAction}><input type="hidden" name="orderId" value={o.id} /><SubmitButton variant="secondary">{t("food.orderPage.cancel")}</SubmitButton></form>
        </>}
        {invoiceId && <Link href={`/account/invoices/${invoiceId}`} className={buttonVariants({ variant: "secondary" })}>{t("food.orderPage.invoice")}</Link>}
      </div>
      <Card className="mt-8 divide-y divide-border">
        <div className="p-4 text-sm"><span className="text-muted">{t("food.orderPage.location")} : </span><Link href={`/locations/${o.location_slug}`} className="font-medium underline-offset-4 hover:underline">{o.location_name}</Link></div>
        {items.map((it, i) => <div key={i} className="flex justify-between p-4 text-sm"><span>{it.quantity} × {tr(it.name, locale)}</span><span>{m(it.unit_price_cents * it.quantity)}</span></div>)}
        <div className="space-y-1 p-4 text-sm">
          <p className="flex justify-between text-muted"><span>{t("food.orderPage.vat")}</span><span>{m(o.tax_cents)}</span></p>
          <p className="flex justify-between text-base font-semibold"><span>{t("food.orderPage.total")}</span><span>{m(o.total_cents)}</span></p>
        </div>
      </Card>
      <Link href={`/food?location=${o.location_slug}#menu`} className="mt-6 inline-block text-sm underline underline-offset-4">{t("food.orderPage.back")}</Link>
    </Container>
  );
}
