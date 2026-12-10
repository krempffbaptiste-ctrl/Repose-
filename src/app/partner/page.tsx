import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { Alert, Badge, Card, EmptyState, PageHeader, Container } from "@/components/ui/primitives";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime, formatMoney } from "@/lib/utils";

export default async function PartnerPortal() {
  const user = await requireUser("/partner");
  if (!user.roles.some((r) => r.role === "partner")) redirect("/forbidden");
  const { t, locale } = await getI18n();
  // RLS (partners_read) only returns partners of organisations where the user holds partner.portal.
  const data = await withUser(user.id, async (tx) => {
    const [p] = await tx<{ id: string; name: string; status: string; is_demo: boolean; commission_pct: string; has_key: boolean; allowed_origins: string[] }[]>`
      select id, name, status, is_demo, commission_pct::text, api_key_hash is not null as has_key, allowed_origins from partners order by created_at limit 1`;
    if (!p) return null;
    const vouchers = await tx<{ id: string; reason: string; value_cents: number; currency: string; valid_until: Date; redeemed_at: Date | null }[]>`select id, reason, value_cents, currency, valid_until, redeemed_at from partner_vouchers where partner_id = ${p.id} order by created_at desc limit 50`;
    const commissions = await tx<{ id: string; amount_cents: number; currency: string; status: string; created_at: Date }[]>`select id, amount_cents, currency, status, created_at from partner_commissions where partner_id = ${p.id} order by created_at desc limit 50`;
    return { p, vouchers, commissions };
  });
  if (!data) return <Container className="py-10"><PageHeader title={t("network.portal.title")} /><EmptyState title={t("network.portal.noPartner")} /></Container>;
  const { p, vouchers, commissions } = data;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ripose.ai";
  const snippet = `<a href="${origin}/book" target="_blank" rel="noopener">Réserver avec RIPOSE</a>`;
  return (
    <Container className="py-10">
      <PageHeader eyebrow={p.name} title={t("network.portal.title")}><Badge tone={p.status === "signed" ? "success" : "warning"}>{t(`admin.partners.statuses.${p.status}`)}</Badge></PageHeader>
      {p.status !== "signed" && <div className="mb-4"><Alert tone="warning">{t("network.portal.notSigned", { status: t(`admin.partners.statuses.${p.status}`) })}</Alert></div>}
      {p.is_demo && <div className="mb-4"><SimulationBadge label={t("common.simulation.demo")} /></div>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl">{t("network.portal.api")}</h2>
          <p className="mt-2 text-sm text-muted">{t("network.portal.apiText")}</p>
          <p className="mt-3 text-sm"><Badge tone={p.has_key ? "success" : "neutral"}>{p.has_key ? t("network.portal.keyConfigured") : t("network.portal.keyMissing")}</Badge></p>
          <p className="mt-3 text-sm">{t("network.portal.origins")} : {p.allowed_origins.length ? p.allowed_origins.join(", ") : t("network.portal.none")}</p>
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-xl">{t("network.portal.widget")}</h2>
          <p className="mt-2 text-sm text-muted">{t("network.portal.widgetText")}</p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-surface-2 p-3 text-xs"><code>{snippet}</code></pre>
        </Card>
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl">{t("network.portal.vouchers")}</h2>
      {!vouchers.length ? <EmptyState title={t("network.portal.vouchersEmpty")} /> : <Card className="divide-y divide-border">{vouchers.map((v) => <div key={v.id} className="flex flex-wrap justify-between gap-2 p-3 text-sm"><span>{t(`network.portal.reasons.${v.reason}`)} · {formatMoney(v.value_cents, v.currency, locale)}</span><span className="text-muted">{v.redeemed_at ? `${t("network.portal.redeemed")} ${formatDateTime(v.redeemed_at, locale)}` : `${t("network.portal.validUntil")} ${formatDateTime(v.valid_until, locale)}`}</span></div>)}</Card>}
      <h2 className="mb-3 mt-8 font-display text-xl">{t("network.portal.commissions")}</h2>
      <p className="mb-3 text-sm text-muted">{t("network.portal.rate", { pct: p.commission_pct })}</p>
      {!commissions.length ? <EmptyState title={t("network.portal.commissionsEmpty")} /> : <Card className="divide-y divide-border">{commissions.map((c) => <div key={c.id} className="flex justify-between p-3 text-sm"><span>{formatDateTime(c.created_at, locale)}</span><span>{formatMoney(c.amount_cents, c.currency, locale)} <Badge>{t(`network.portal.statuses.${c.status}`)}</Badge></span></div>)}</Card>}
    </Container>
  );
}
