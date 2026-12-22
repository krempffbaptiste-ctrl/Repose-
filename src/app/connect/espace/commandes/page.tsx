import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { listOrders } from "@/server/connect/orders";
import { requireBuyer } from "@/server/connect/session";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.orders.title") }; }
export default async function OrdersPage() {
  const { t, locale } = await getI18n();
  const { user, current } = await requireBuyer();
  const rows = await listOrders(user.id, { customerId: current.customer_id });
  return (
    <>
      <h1 className="font-display text-4xl">{t("connect.space.orders.title")}</h1>
      <div className="mt-8">{rows.length ? <ul className="divide-y divide-border border-y border-border">{rows.map((o) => (
        <li key={o.id}><Link href={`/connect/espace/commandes/${o.id}`} className="grid gap-1 py-4 hover:bg-surface-2 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-center sm:gap-4 sm:px-3">
          <span><span className="font-medium">{o.reference}</span><span className="block text-sm text-muted">{t("connect.space.orders.units", { n: o.units })} · {t(`connect.price.${o.acquisition}`)}</span></span><span className="text-sm text-muted">{formatDateTime(o.created_at, locale, undefined, { dateStyle: "medium" })}</span>
          <span className="tabular-nums">{formatMoney(o.total_cents, o.currency, locale)}</span><span><Badge tone={o.status === "cancelled" ? "neutral" : o.status === "pending_payment" ? "warning" : "sage"}>{t(`connect.space.orderStatus.${o.status}`)}</Badge></span>
        </Link></li>))}</ul> : <EmptyState title={t("connect.space.orders.empty")} description={t("connect.space.orders.emptyText")} />}</div>
    </>
  );
}
