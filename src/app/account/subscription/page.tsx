import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Alert, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { formatDateTime, formatMoney, tr } from "@/lib/utils";
import { cancelSubscriptionAction, paySubscriptionAction, resumeSubscriptionAction } from "../actions";

export default async function SubscriptionPage() {
  const user = await requireUser("/account/subscription");
  const { t, locale } = await getI18n();
  const data = await withUser(user.id, async (tx) => {
    const [s] = await tx<{ id: string; status: string; current_period_start: Date | null; current_period_end: Date | null; cancel_at_period_end: boolean; credits_remaining_cents: number; name: Record<string, string>; price_cents: number; currency: string; included_access: Record<string, { per_month: number }>; is_hypothesis: boolean }[]>`
      select s.id, s.status, s.current_period_start, s.current_period_end, s.cancel_at_period_end, s.credits_remaining_cents, p.name, p.price_cents, p.currency, p.included_access, p.is_hypothesis
      from subscriptions s join membership_plans p on p.id = s.plan_id where s.user_id = ${user.id} and s.status in ('active','past_due','pending_payment') order by s.created_at desc limit 1`;
    if (!s) return null;
    const usage = await tx<{ access_kind: string; n: number }[]>`select access_kind, count(*)::int as n from subscription_usage where subscription_id = ${s.id} and period_start = ${s.current_period_start} group by access_kind`;
    return { s, usage };
  });
  if (!data) return (<><PageHeader title={t("account.subscription.title")} /><EmptyState title={t("account.subscription.none")} action={<Link href="/pass" className={buttonVariants()}>{t("account.subscription.choose")}</Link>} /></>);
  const { s, usage } = data;
  const end = s.current_period_end ? formatDateTime(s.current_period_end, locale) : "";
  return (
    <>
      <PageHeader title={t("account.subscription.title")} />
      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl">{tr(s.name, locale)}</h2>
          <Badge tone={s.status === "active" ? "success" : "warning"}>{t(`account.subscription.statuses.${s.status}`)}</Badge>
          <span className="ml-auto font-medium">{formatMoney(s.price_cents, s.currency, locale)} {t("common.labels.perMonth")}</span>
        </div>
        {s.is_hypothesis && <p className="mt-1 text-xs text-muted">{t("common.labels.hypothesis")}</p>}
        {s.current_period_start && s.current_period_end && <p className="mt-3 text-sm text-muted">{t("account.subscription.period", { from: formatDateTime(s.current_period_start, locale), to: end })}</p>}
        {s.status === "pending_payment" && <form action={paySubscriptionAction} className="mt-4"><input type="hidden" name="subscriptionId" value={s.id} /><p className="mb-2 text-sm">{t("account.subscription.pending")}</p><SubmitButton>{t("account.subscription.pay")}</SubmitButton></form>}
        {s.status === "past_due" && <div className="mt-4"><Alert tone="warning">{t("account.subscription.pastDue")}</Alert></div>}
        {s.status === "active" && <>
          <h3 className="mt-6 font-medium">{t("account.subscription.usage")}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {Object.entries(s.included_access).map(([k, v]) => <li key={k} className="rounded-xl bg-surface-2 px-3 py-2 text-sm">{t(`access.kind.${k}`)} — {t("account.subscription.used", { used: usage.find((u) => u.access_kind === k)?.n ?? 0, quota: v.per_month })}</li>)}
          </ul>
          {s.credits_remaining_cents > 0 && <p className="mt-3 text-sm">{t("account.subscription.credits")} : {formatMoney(s.credits_remaining_cents, s.currency, locale)} <Badge tone="warning">{t("common.comingSoon")}</Badge></p>}
          <div className="mt-6 border-t border-border pt-4">
            {s.cancel_at_period_end ? <><p className="mb-3 text-sm">{t("account.subscription.cancelled", { date: end })}</p><form action={resumeSubscriptionAction}><SubmitButton variant="secondary">{t("account.subscription.resume")}</SubmitButton></form></>
              : <><p className="mb-3 text-sm text-muted">{t("account.subscription.cancelText", { date: end })}</p><form action={cancelSubscriptionAction}><SubmitButton variant="secondary">{t("account.subscription.cancel")}</SubmitButton></form></>}
          </div>
        </>}
      </Card>
    </>
  );
}
