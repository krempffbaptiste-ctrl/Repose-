import { getI18n } from "@/i18n/server";
import { incidents } from "@/server/ops";
import { Alert, Badge, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { LocationPicker, opsContext } from "../shared";
import { incidentAction } from "../actions";

export default async function IncidentsPage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user, locations, current } = await opsContext(["ops.incidents", "ops.security"], "/ops/incidents", (await searchParams).loc);
  const { t, locale } = await getI18n();
  const list = await incidents(user.id, current.id);
  const sos = list.filter((i) => i.kind === "sos" && ["open", "acknowledged"].includes(i.status));
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.incidents.title")} />
      <LocationPicker t={t} locations={locations} current={current} />
      {sos.length > 0 && <div className="mb-4" role="alert"><Alert tone="danger" title="SOS">{t("ops.incidents.sosBanner", { n: sos.length })}</Alert></div>}
      {!list.length ? <EmptyState title={t("ops.incidents.empty")} /> : (
        <Card className="divide-y divide-border">{list.map((i) => (
          <div key={i.id} className={`flex flex-wrap items-center gap-3 p-4 text-sm ${i.kind === "sos" && i.status !== "resolved" ? "bg-danger/5" : ""}`}>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t(`ops.incidents.kinds.${i.kind}`)}{i.resource ? ` · ${i.resource}` : ""}</p>
              {i.description && <p className="text-muted">{i.description}</p>}
              <p className="text-xs text-muted">{formatDateTime(i.created_at, locale, current.timezone)}</p>
            </div>
            <Badge tone={i.severity === "critical" ? "danger" : i.severity === "high" ? "warning" : "neutral"}>{t(`ops.incidents.severity.${i.severity}`)}</Badge>
            <Badge tone={i.status === "resolved" ? "success" : "neutral"}>{t(`ops.incidents.status.${i.status}`)}</Badge>
            {i.status === "open" && <form action={incidentAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="op" value="acknowledge" /><SubmitButton variant="secondary">{t("ops.incidents.acknowledge")}</SubmitButton></form>}
            {["open", "acknowledged"].includes(i.status) && <form action={incidentAction}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="op" value="resolve" /><SubmitButton>{t("ops.incidents.resolve")}</SubmitButton></form>}
          </div>))}</Card>
      )}
      <p className="mt-4 text-sm text-muted">{t("ops.incidents.sosNote")}</p>
    </>
  );
}
