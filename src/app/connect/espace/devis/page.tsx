import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requireBuyer } from "@/server/connect/session";
import { listQuotes } from "@/server/connect/space";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.quotes.title") }; }
export default async function QuotesPage() {
  const { t, locale } = await getI18n();
  const { user, current } = await requireBuyer();
  const rows = await listQuotes(user.id, current.customer_id);
  const cta = <Link href="/connect/configurateur" className={buttonVariants()}>{t("connect.cta.quote")}</Link>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-4xl">{t("connect.space.quotes.title")}</h1>{rows.length > 0 && cta}</div>
      <div className="mt-8">{rows.length ? <ul className="divide-y divide-border border-y border-border">{rows.map((q) => (
        <li key={q.id}><Link href={`/connect/devis/${q.reference}`} className="grid gap-1 py-4 hover:bg-surface-2 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-center sm:gap-4 sm:px-3">
          <span><span className="font-medium">{q.reference}</span><span className="block text-sm text-muted">{t(`connect.request.kinds.${q.kind}`)}</span></span><span className="text-sm text-muted">{formatDateTime(q.created_at, locale, undefined, { dateStyle: "medium" })}</span>
          <span className="tabular-nums">{q.acquisition && `${formatMoney(q.subtotal_cents, q.currency, locale)} ${t(q.acquisition === "rental" ? "connect.price.perMonth" : "connect.price.excl")}`}</span><span><Badge tone={q.status === "sent" && !q.expired ? "sage" : q.status === "accepted" ? "success" : "neutral"}>{t(`connect.request.status.${q.expired && q.status === "sent" ? "expired" : q.status}`)}</Badge></span>
        </Link></li>))}</ul> : <EmptyState title={t("connect.space.quotes.empty")} action={cta} />}</div>
    </>
  );
}
