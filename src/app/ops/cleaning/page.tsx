import { getI18n } from "@/i18n/server";
import { cleaningTasks, resourcesAt } from "@/server/ops";
import { Badge, Card, EmptyState, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatTime, tr } from "@/lib/utils";
import { LocationPicker, opsContext } from "../shared";
import { completeCleaningAction, manualCleaningAction, toggleChecklistAction } from "../actions";

export default async function CleaningPage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user, locations, current } = await opsContext(["ops.cleaning"], "/ops/cleaning", (await searchParams).loc);
  const { t, locale } = await getI18n();
  const [tasks, resources] = await Promise.all([cleaningTasks(user.id, current.id), resourcesAt(current.id)]);
  const now = Date.now();
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.cleaning.title")} />
      <LocationPicker t={t} locations={locations} current={current} />
      {!tasks.length ? <EmptyState title={t("ops.cleaning.empty")} /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{tasks.map((task) => {
          const open = !["done", "verified"].includes(task.status);
          const late = open && task.due_at.getTime() < now;
          return (
            <Card key={task.id} className={`p-4 ${late ? "border-danger/50" : ""}`}>
              <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{task.resource ?? t("ops.cleaning.general")}</p>
                <Badge tone={open ? (late ? "danger" : "warning") : "success"}>{t(`ops.cleaning.status.${task.status}`)}</Badge></div>
              <p className="mt-1 text-xs text-muted">{t(`ops.cleaning.trigger.${task.trigger}`)} · {t("ops.cleaning.due", { time: formatTime(task.due_at, locale, current.timezone) })}</p>
              <ul className="mt-3 space-y-1">{task.checklist.map((c) => (
                <li key={c.key}>{open ? (
                  <form action={toggleChecklistAction}><input type="hidden" name="taskId" value={task.id} /><input type="hidden" name="key" value={c.key} />
                    <button type="submit" role="checkbox" aria-checked={c.done} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2">
                      <span aria-hidden className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${c.done ? "border-accent bg-accent text-white" : "border-border"}`}>{c.done ? "✓" : ""}</span>{tr(c.label, locale)}</button></form>
                ) : <span className="flex items-center gap-2 px-2 py-1 text-sm text-muted">✓ {tr(c.label, locale)}</span>}</li>))}</ul>
              {open && (
                <ActionForm action={completeCleaningAction} className="mt-3 space-y-2">
                  <input type="hidden" name="taskId" value={task.id} />
                  <Input name="notes" maxLength={1000} placeholder={t("ops.cleaning.notes")} aria-label={t("ops.cleaning.notes")} />
                  <SubmitButton>{t("ops.cleaning.complete")}</SubmitButton>
                </ActionForm>
              )}
            </Card>
          );
        })}</div>
      )}
      <Card className="mt-6 p-5">
        <h2 className="font-medium">{t("ops.cleaning.create")}</h2>
        <ActionForm action={manualCleaningAction} className="mt-3 flex flex-wrap items-center gap-2">
          <input type="hidden" name="locationId" value={current.id} />
          <Select name="resourceId" className="h-10 w-64" aria-label={t("ops.desk.resource")}><option value="">{t("ops.cleaning.general")}</option>{resources.map((r) => <option key={r.id} value={r.id}>{r.code} · {r.name}</option>)}</Select>
          <SubmitButton variant="secondary">{t("common.actions.create")}</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
