import { getI18n } from "@/i18n/server";
import { maintenanceData, resourcesAt } from "@/server/ops";
import { Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { SimulationBadge } from "@/components/simulation-badge";
import { LocationPicker, opsContext } from "../shared";
import { createMaintenanceAction, maintenanceStatusAction, partAction, resourceOpsStatusAction } from "../actions";

export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user, locations, current } = await opsContext(["ops.maintenance"], "/ops/maintenance", (await searchParams).loc);
  const { t } = await getI18n();
  const [{ tasks, parts, devices }, resources] = await Promise.all([maintenanceData(user.id, current.id), resourcesAt(current.id)]);
  const prioTone = (p: string) => (p === "critical" ? "danger" : p === "high" ? "warning" : "neutral") as "danger" | "warning" | "neutral";
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.maintenance.title")} />
      <LocationPicker t={t} locations={locations} current={current} />
      <h2 className="mb-3 font-display text-xl">{t("ops.maintenance.tasks")}</h2>
      {!tasks.length ? <EmptyState title={t("ops.maintenance.empty")} /> : (
        <Card className="divide-y divide-border">{tasks.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <div className="min-w-0 flex-1"><p className="font-medium">{m.title}{m.resource ? ` · ${m.resource}` : ""}</p>{m.description && <p className="text-muted">{m.description}</p>}<p className="text-xs text-muted">{t(`ops.maintenance.kinds.${m.kind}`)}</p></div>
            <Badge tone={prioTone(m.priority)}>{t(`ops.maintenance.priorities.${m.priority}`)}</Badge>
            <form action={maintenanceStatusAction} className="flex items-center gap-2"><input type="hidden" name="taskId" value={m.id} />
              <Select name="status" defaultValue={m.status} className="h-9 w-44" aria-label={t("common.labels.status")}>{["open", "in_progress", "waiting_parts", "done", "cancelled"].map((s) => <option key={s} value={s}>{t(`ops.maintenance.status.${s}`)}</option>)}</Select>
              <SubmitButton variant="secondary">{t("common.actions.save")}</SubmitButton></form>
          </div>))}</Card>
      )}
      <Card className="mt-4 p-5">
        <h3 className="font-medium">{t("ops.maintenance.create")}</h3>
        <ActionForm action={createMaintenanceAction} className="mt-3 grid gap-3 md:grid-cols-4">
          <input type="hidden" name="locationId" value={current.id} />
          <Field label={t("ops.maintenance.titleField")} htmlFor="title"><Input id="title" name="title" required maxLength={160} /></Field>
          <Field label={t("ops.desk.resource")} htmlFor="resourceId"><Select id="resourceId" name="resourceId"><option value="">—</option>{resources.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.name}</option>)}</Select></Field>
          <Field label={t("ops.maintenance.kind")} htmlFor="kind"><Select id="kind" name="kind"><option value="corrective">{t("ops.maintenance.kinds.corrective")}</option><option value="preventive">{t("ops.maintenance.kinds.preventive")}</option></Select></Field>
          <Field label={t("ops.maintenance.priority")} htmlFor="priority"><Select id="priority" name="priority" defaultValue="normal">{["low", "normal", "high", "critical"].map((p) => <option key={p} value={p}>{t(`ops.maintenance.priorities.${p}`)}</option>)}</Select></Field>
          <div className="md:col-span-4"><Field label={t("ops.maintenance.description")} htmlFor="description"><Textarea id="description" name="description" rows={2} maxLength={2000} /></Field></div>
          <div className="md:col-span-4"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("ops.maintenance.resources")}</h2>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{resources.map((r) => (
        <Card key={r.id} className="flex items-center gap-2 p-3 text-sm">
          <span className="flex-1">{r.code} · {r.name}</span>
          <Badge tone={r.status === "available" ? "success" : r.status === "emergency" ? "danger" : "warning"}>{t(`admin.locations.resourceStatus.${r.status}`)}</Badge>
          {["available", "out_of_service", "maintenance"].includes(r.status) && <form action={resourceOpsStatusAction}><input type="hidden" name="resourceId" value={r.id} /><input type="hidden" name="status" value={r.status === "available" ? "out_of_service" : "available"} /><SubmitButton variant="secondary">{r.status === "available" ? t("ops.maintenance.setOos") : t("ops.maintenance.setAvailable")}</SubmitButton></form>}
        </Card>))}</div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section><h2 className="mb-3 font-display text-xl">{t("ops.maintenance.parts")}</h2>
          <Card className="divide-y divide-border">{parts.map((p) => (
            <div key={p.id} className="flex items-center gap-2 p-3 text-sm"><span className="flex-1">{p.name} <span className="font-mono text-xs text-muted">{p.sku}</span></span>
              {p.quantity <= p.min_quantity && <Badge tone="warning">{t("ops.maintenance.low")}</Badge>}
              <form action={partAction}><input type="hidden" name="partId" value={p.id} /><input type="hidden" name="delta" value="-1" /><button type="submit" className="h-8 w-8 rounded-full border border-border" aria-label={`− ${p.name}`}>−</button></form>
              <span className="w-8 text-center tabular-nums">{p.quantity}</span>
              <form action={partAction}><input type="hidden" name="partId" value={p.id} /><input type="hidden" name="delta" value="1" /><button type="submit" className="h-8 w-8 rounded-full border border-border" aria-label={`+ ${p.name}`}>+</button></form>
            </div>))}</Card></section>
        <section aria-labelledby="devices-title"><h2 id="devices-title" className="mb-3 flex items-center gap-2 font-display text-xl">{t("ops.maintenance.devices")} <SimulationBadge label={t("common.simulation.iot")} /></h2>
          <Card className="max-h-96 divide-y divide-border overflow-y-auto focus-visible:outline-2" tabIndex={0} role="region" aria-labelledby="devices-title">{devices.map((d) => (
            <div key={d.id} className="flex items-center gap-2 p-3 text-sm"><span className="flex-1">{d.label} <span className="text-xs text-muted">{d.kind}</span></span>{d.adapter === "simulation" && <Badge tone="sand">{t("ops.maintenance.simulated")}</Badge>}<Badge tone={d.status === "online" ? "success" : "warning"}>{d.status}</Badge></div>))}</Card></section>
      </div>
    </>
  );
}
