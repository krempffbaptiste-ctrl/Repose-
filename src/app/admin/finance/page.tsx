import { getI18n } from "@/i18n/server";
import { refundablePayments } from "@/server/admin";
import { Badge, Card, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { guard } from "../guard";
import { refundAction } from "../actions";

export default async function FinancePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { user } = await guard(["finance.refund"], "/admin/finance");
  const { t, locale } = await getI18n();
  const q = (await searchParams).q ?? "";
  const rows = await refundablePayments(user.id, q);
  return (
    <>
      <PageHeader title={t("admin.finance.title")} description={t("admin.finance.intro")} />
      <div className="mb-4"><SimulationBadge label={t("common.simulation.payment")} /></div>
      <form method="get" className="mb-4 flex gap-2"><Input name="q" defaultValue={q} placeholder={t("admin.finance.search")} aria-label={t("admin.finance.search")} className="max-w-xs" /><Button type="submit" variant="secondary">{t("common.actions.search")}</Button></form>
      {!rows.length ? <EmptyState title="—" /> : (
        <div className="space-y-3">{rows.map((p) => {
          const left = p.amount_cents - p.refunded_cents;
          return (
            <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4 text-sm">
              <div className="min-w-0 flex-1"><p className="font-medium">{p.reference ?? "—"} · {p.location}</p><p className="text-muted">{p.succeeded_at ? formatDateTime(p.succeeded_at, locale) : ""} · {t("admin.finance.provider")} {p.provider}</p></div>
              <span>{t("admin.finance.amount")} {formatMoney(p.amount_cents, p.currency, locale)}</span>
              {p.refunded_cents > 0 && <Badge tone="warning">{t("admin.finance.refunded")} {formatMoney(p.refunded_cents, p.currency, locale)}</Badge>}
              {left > 0 && (
                <ActionForm action={refundAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="paymentId" value={p.id} />
                  <Input name="amount" type="number" min={1} max={left} defaultValue={left} className="h-9 w-28" aria-label={t("admin.finance.amountToRefund")} />
                  <Input name="reason" maxLength={200} placeholder={t("admin.finance.reason")} className="h-9 w-40" aria-label={t("admin.finance.reason")} required />
                  <SubmitButton variant="danger">{t("admin.finance.refund")}</SubmitButton>
                </ActionForm>
              )}
            </Card>
          );
        })}</div>
      )}
    </>
  );
}
