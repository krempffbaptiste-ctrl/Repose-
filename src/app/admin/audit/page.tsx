import { getI18n } from "@/i18n/server";
import { withUser } from "@/server/db";
import { Card, Input, PageHeader } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";
import { guard } from "../guard";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const { user } = await guard(["audit.read"], "/admin/audit");
  const { t, locale } = await getI18n();
  const action = ((await searchParams).action ?? "").replace(/[^a-z._]/g, "").slice(0, 60);
  const rows = await withUser(user.id, (tx) => tx<{ id: string; action: string; entity: string; entity_id: string | null; actor: string | null; location: string | null; metadata: Record<string, unknown>; created_at: Date }[]>`
    select a.id::text, a.action, a.entity, a.entity_id, coalesce((select email::text from users u where u.id = a.actor_id), left(a.actor_id::text, 8)) as actor, (select name from locations l where l.id = a.location_id) as location, a.metadata, a.created_at
    from audit_logs a where (${action} = '' or a.action like ${action + "%"}) order by a.id desc limit 200`);
  return (
    <>
      <PageHeader title={t("admin.audit.title")} description={t("admin.audit.intro")} />
      <form method="get" className="mb-4 flex gap-2"><Input name="action" defaultValue={action} placeholder="role.grant" aria-label={t("admin.audit.filter")} className="max-w-xs" /><Button type="submit" variant="secondary">{t("common.actions.filter")}</Button></form>
      <Card className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-2">{t("admin.audit.when")}</th><th className="p-2">{t("admin.audit.actor")}</th><th className="p-2">{t("admin.audit.action")}</th><th className="p-2">{t("admin.audit.entity")}</th><th className="p-2">{t("admin.filters.location")}</th><th className="p-2">metadata</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-b border-border align-top last:border-0"><td className="whitespace-nowrap p-2">{formatDateTime(r.created_at, locale)}</td><td className="p-2">{r.actor ?? "system"}</td><td className="p-2 font-mono">{r.action}</td><td className="p-2">{r.entity}{r.entity_id ? ` ${r.entity_id.slice(0, 8)}` : ""}</td><td className="p-2">{r.location ?? ""}</td><td className="max-w-xs break-all p-2 font-mono text-muted">{JSON.stringify(r.metadata)}</td></tr>)}</tbody>
        </table>
      </Card>
    </>
  );
}
