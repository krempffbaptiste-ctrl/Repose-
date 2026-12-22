import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, Select } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { ORDER_STATUSES } from "@/lib/connect";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { listOrders } from "@/server/connect/orders";
import { DataTable } from "../table";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { t, locale } = await getI18n();
  const u = await requireUser(), sp = await searchParams, k = "connectAdmin.orders";
  const status = ORDER_STATUSES.find((s) => s === sp.status);
  const rows = await listOrders(u.id, { status });
  return (
    <>
      {/* a plain link: the CSV is a download, not a page */}
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl">{t(`${k}.title`)}</h1><a href="/admin/connect/export" className={buttonVariants({ variant: "secondary", size: "sm" })}>{t(`${k}.export`)}</a></div>
      <form className="mt-5 flex items-end gap-3 text-sm"><label><span className="mb-1.5 block font-medium">{t(`${k}.status`)}</span><Select name="status" defaultValue={status ?? ""}><option value="">{t("connectAdmin.quotes.all")}</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{t(`connect.space.orderStatus.${s}`)}</option>)}</Select></label><Button type="submit" variant="secondary">{t("connectAdmin.quotes.filter")}</Button></form>
      <DataTable label={t(`${k}.title`)} empty={t("connectAdmin.none")} head={[t("connectAdmin.quotes.request"), t("connect.form.establishment"), t("connectAdmin.customers.units"), t("connect.request.grand"), t("connect.space.orders.payment"), t(`${k}.status`)]} rows={rows.map((o) => ({ key: o.id, cells: [
        <span key="r"><Link href={`/admin/connect/orders/${o.id}`} className="font-medium underline underline-offset-4">{o.reference}</Link><span className="block text-muted">{formatDateTime(o.created_at, locale)}</span></span>,
        <span key="c">{o.customer_name}{o.is_demo && <> <Badge tone="warning">{t("connectAdmin.demo")}</Badge></>}</span>, o.units, formatMoney(o.total_cents, o.currency, locale), t(`connect.space.paymentStatus.${o.payment_status}`), <Badge key="s">{t(`connect.space.orderStatus.${o.status}`)}</Badge>] }))} />
    </>
  );
}
