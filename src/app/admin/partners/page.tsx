import { getI18n } from "@/i18n/server";
import { withUser } from "@/server/db";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { guard } from "../guard";

export default async function PartnersAdmin() {
  const { user } = await guard(["network.manage"], "/admin/partners");
  const { t } = await getI18n();
  const rows = await withUser(user.id, (tx) => tx<{ id: string; name: string; kind: string; status: string; is_demo: boolean; commission_pct: string; contract_signed_at: Date | null; vouchers: number; commissions: number }[]>`
    select p.id, p.name, p.kind, p.status, p.is_demo, p.commission_pct::text, p.contract_signed_at,
      (select count(*)::int from partner_vouchers v where v.partner_id = p.id) as vouchers, (select count(*)::int from partner_commissions c where c.partner_id = p.id) as commissions
    from partners p order by p.name`);
  const franchises = await withUser(user.id, (tx) => tx<{ id: string; territory: string; status: string; org: string }[]>`select f.id, f.territory, f.status, o.name as org from franchises f join organizations o on o.id = f.organization_id order by o.name`);
  return (
    <>
      <PageHeader title={t("admin.partners.title")} description={t("admin.partners.intro")} />
      {!rows.length ? <EmptyState title="—" /> : <Card className="divide-y divide-border">{rows.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
          <p className="flex-1 font-medium">{p.name} <span className="text-muted">· {p.kind}</span></p>
          {p.is_demo && <Badge tone="sand">{t("common.simulation.demo")}</Badge>}
          <Badge tone={p.status === "signed" ? "success" : "warning"}>{t(`admin.partners.statuses.${p.status}`)}</Badge>
          <span>{t("admin.partners.commission")} {p.commission_pct} %</span><span className="text-muted">{p.vouchers} / {p.commissions}</span>
        </div>))}</Card>}
      {franchises.length > 0 && <Card className="mt-6 divide-y divide-border">{franchises.map((f) => <div key={f.id} className="flex justify-between p-4 text-sm"><span>{f.org} · {f.territory}</span><Badge>{f.status}</Badge></div>)}</Card>}
    </>
  );
}
