import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";

export default async function RewardsPage() {
  const user = await requireUser("/account/rewards");
  const { t, locale } = await getI18n();
  const { acc, txs, ref } = await withUser(user.id, async (tx) => ({
    acc: (await tx<{ points_balance: number; lifetime_points: number; tier: string }[]>`select points_balance, lifetime_points, tier from loyalty_accounts where user_id = ${user.id}`)[0],
    txs: await tx<{ points: number; reason: string; created_at: Date }[]>`select points, reason, created_at from loyalty_transactions where user_id = ${user.id} order by created_at desc limit 50`,
    ref: (await tx<{ code: string }[]>`select code from referrals where referrer_id = ${user.id} order by created_at limit 1`)[0],
  }));
  return (
    <>
      <PageHeader title={t("account.rewards.title")} description={t("account.rewards.earn")} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-5"><p className="text-xs text-muted">{t("account.rewards.points")}</p><p className="font-display text-3xl">{acc?.points_balance ?? 0}</p></Card>
        <Card className="p-5"><p className="text-xs text-muted">{t("account.rewards.tier")}</p><p className="font-display text-3xl">{t(`account.rewards.tiers.${acc?.tier ?? "essential"}`)}</p></Card>
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl">{t("account.rewards.history")}</h2>
      {txs.length ? <Card className="divide-y divide-border">{txs.map((x, i) => <div key={i} className="flex justify-between p-3 text-sm"><span>{t(`account.rewards.reasons.${x.reason}`)} · <span className="text-muted">{formatDateTime(x.created_at, locale)}</span></span><span className={x.points < 0 ? "text-danger" : ""}>{x.points > 0 ? "+" : ""}{x.points}</span></div>)}</Card> : <EmptyState title={t("account.rewards.empty")} />}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card className="p-5"><h2 className="font-display text-xl">{t("account.rewards.referral")}</h2><p className="mt-2 text-sm text-muted">{t("account.rewards.referralText")}</p>{ref && <p className="mt-3"><code className="rounded-lg bg-surface-2 px-3 py-1.5 text-lg">{ref.code}</code></p>}</Card>
        <Card className="p-5"><div className="flex items-center gap-2"><h2 className="font-display text-xl">{t("account.rewards.gift")}</h2><Badge>{t("common.comingSoon")}</Badge></div><p className="mt-2 text-sm text-muted">{t("account.rewards.giftText")}</p></Card>
      </div>
    </>
  );
}
