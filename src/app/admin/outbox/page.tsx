import { getI18n } from "@/i18n/server";
import { emailOutbox } from "@/server/admin";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime } from "@/lib/utils";
import { guard } from "../guard";

export default async function OutboxPage() {
  const { user } = await guard(["users.manage", "support.manage"], "/admin/outbox");
  const { t, locale } = await getI18n();
  const rows = await emailOutbox(user.id).catch(() => []);
  return (
    <>
      <PageHeader title={t("admin.outbox.title")} description={t("admin.outbox.intro")} />
      {rows.some((r) => r.status === "simulated") && <div className="mb-4"><SimulationBadge label={t("common.simulation.email")} /></div>}
      {!rows.length ? <EmptyState title="—" /> : <Card className="divide-y divide-border">{rows.map((r) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
          <span className="w-40 truncate font-mono text-xs">{r.to_masked}</span><span className="min-w-0 flex-1 truncate">{r.subject} <span className="text-muted">· {r.template}</span></span>
          <Badge tone={r.status === "sent" ? "success" : r.status === "failed" ? "danger" : "warning"}>{r.status}</Badge><span className="text-xs text-muted">{formatDateTime(r.created_at, locale)}</span>
        </div>))}</Card>}
    </>
  );
}
