import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { EmptyState } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requireBuyer } from "@/server/connect/session";
import { listInvoices } from "@/server/connect/space";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.invoices.title") }; }
export default async function InvoicesPage() {
  const { t, locale } = await getI18n();
  const { user, current } = await requireBuyer();
  const rows = await listInvoices(user.id, current.customer_id);
  return (
    <>
      <h1 className="font-display text-4xl">{t("connect.space.invoices.title")}</h1>
      <div className="mt-8">{rows.length ? <ul className="divide-y divide-border border-y border-border">{rows.map((i) => (
        <li key={i.id} className="grid gap-1 py-4 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-center sm:gap-4"><span><span className="font-medium">{t(`connect.space.invoices.kind.${i.kind}`)} {i.number}</span><span className="block text-sm text-muted">{t("connect.space.invoices.order", { ref: i.order_reference })}</span></span><span className="text-sm text-muted">{formatDateTime(i.issued_at, locale, undefined, { dateStyle: "medium" })}</span><span className="tabular-nums">{formatMoney(i.total_cents, i.currency, locale)}</span><Link href={`/account/invoices/${i.id}`} className="font-medium text-accent underline underline-offset-4">{t("connect.space.invoices.open")}<span className="sr-only"> {i.number}</span></Link></li>))}</ul> : <EmptyState title={t("connect.space.invoices.empty")} />}</div>
    </>
  );
}
