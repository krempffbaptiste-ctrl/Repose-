import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Alert, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { requireBuyer } from "@/server/connect/session";
import { listContracts } from "@/server/connect/space";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.contracts.title") }; }
export default async function ContractsPage() {
  const { t, locale } = await getI18n();
  const { user, current } = await requireBuyer();
  const rows = await listContracts(user.id, current.customer_id);
  const day = (d: string) => formatDateTime(`${d}T12:00:00Z`, locale, undefined, { dateStyle: "medium" });
  return (
    <>
      <h1 className="font-display text-4xl">{t("connect.space.contracts.title")}</h1>
      <div className="mt-8 space-y-4">{rows.length ? rows.map((k) => (
        <Card key={k.id} className="p-6"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{k.reference}</h2><Badge tone={k.status === "active" ? "success" : "neutral"}>{t(`connect.space.contracts.status.${k.status}`)}</Badge></div>
          <p className="mt-2">{formatMoney(k.monthly_cents, k.currency, locale)} {t("connect.space.contracts.monthly")}</p>
          <p className="text-sm text-muted">{k.starts_on && t("connect.space.contracts.period", { from: day(k.starts_on), to: k.ends_on ? day(k.ends_on) : t("connect.space.contracts.open") })}{k.order_reference && ` · ${t("connect.space.invoices.order", { ref: k.order_reference })}`}</p>{k.terms && <p className="mt-3 whitespace-pre-line text-sm">{k.terms}</p>}</Card>)) : <EmptyState title={t("connect.space.contracts.empty")} />}
        <Alert>{t("connect.space.contracts.autopay")}</Alert></div>
    </>
  );
}
