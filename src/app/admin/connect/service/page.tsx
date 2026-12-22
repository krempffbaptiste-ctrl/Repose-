import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { listService } from "@/server/connect/space";
import { serviceUpdateAction } from "../actions";

export default async function AdminService() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.service", m = "connect.space.maintenance";
  const rows = await listService(u.id);
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <div className="mt-6 space-y-4">{rows.length ? rows.map((s) => (
        <Card key={s.id} className="p-5"><div className="flex flex-wrap justify-between gap-3"><h2 className="font-semibold">{s.reference} — {s.customer_name}{s.unit_label && ` · ${s.unit_label}`} {s.is_demo && <Badge tone="warning">{t("connectAdmin.demo")}</Badge>}</h2><Badge tone={s.category === "safety" ? "danger" : "neutral"}>{t(`${m}.categories.${s.category}`)}</Badge></div>
          <p className="mt-2 whitespace-pre-line text-sm">{s.description}</p><p className="mb-4 mt-1 text-sm text-muted">{formatDateTime(s.created_at, locale)}</p>
          <ActionForm key={JSON.stringify(s)} action={serviceUpdateAction} className="space-y-4"><input type="hidden" name="id" value={s.id} /><div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("connectAdmin.orders.status")} htmlFor={`s-${s.id}`}><Select id={`s-${s.id}`} name="status" defaultValue={s.status}>{(["open", "scheduled", "in_progress", "resolved", "closed"] as const).map((x) => <option key={x} value={x}>{t(`${m}.status.${x}`)}</option>)}</Select></Field>
            <Field label={t(`${k}.schedule`)} htmlFor={`d-${s.id}`}><Input id={`d-${s.id}`} name="scheduledFor" type="date" defaultValue={s.scheduled_for ?? ""} /></Field></div>
            <Field label={t(`${k}.reply`)} htmlFor={`r-${s.id}`}><Textarea id={`r-${s.id}`} name="reply" maxLength={2000} defaultValue={s.reply ?? ""} /></Field><SubmitButton variant="secondary">{t("connectAdmin.save")}</SubmitButton></ActionForm></Card>)) : <p className="text-muted">{t("connectAdmin.none")}</p>}</div>
    </>
  );
}
