import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/utils";

export default async function InvoicesPage() {
  const user = await requireUser("/account/invoices");
  const { t, locale } = await getI18n();
  const rows = await withUser(user.id, (tx) => tx<{ id: string; number: string; kind: string; total_cents: number; currency: string; issued_at: Date }[]>`
    select id, number, kind, total_cents, currency, issued_at from invoices where user_id = ${user.id} order by issued_at desc limit 200`);
  return (
    <>
      <PageHeader title={t("account.invoices.title")} />
      {!rows.length ? <EmptyState title={t("account.invoices.empty")} /> : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border text-left text-muted"><th className="p-3">{t("account.invoices.number")}</th><th className="p-3">{t("account.invoices.date")}</th><th className="p-3 text-right">{t("account.invoices.amount")}</th><th className="p-3"><span className="sr-only">{t("account.invoices.open")}</span></th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-border last:border-0"><td className="p-3">{t(`account.invoices.kind.${r.kind}`)} {r.number}</td><td className="p-3">{formatDateTime(r.issued_at, locale)}</td><td className="p-3 text-right">{formatMoney(r.total_cents, r.currency, locale)}</td><td className="p-3 text-right"><Link className="underline underline-offset-4" href={`/account/invoices/${r.id}`}>{t("account.invoices.open")}</Link></td></tr>)}</tbody>
          </table>
        </Card>
      )}
    </>
  );
}
