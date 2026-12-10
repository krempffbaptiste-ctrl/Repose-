import { captureError } from "@/server/observability";
import { getI18n } from "@/i18n/server";
import { Alert, Badge, Card, EmptyState, Input, PageHeader } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { guard } from "../guard";
import { verifyPractitionerAction } from "../actions";

export default async function PractitionersPage() {
  const { user } = await guard(["practitioners.verify"], "/admin/practitioners");
  const { t, locale } = await getI18n();
  let list: Awaited<ReturnType<typeof import("@/server/practitioners").listPendingPractitioners>> | null = null;
  try { list = await (await import("@/server/practitioners")).listPendingPractitioners(user.id); } catch (e) { void captureError(e, { kind: "action" }); }
  return (
    <>
      <PageHeader title={t("admin.practitioners.title")} description={t("admin.practitioners.intro")} />
      {list === null ? <Alert tone="warning">{t("admin.practitioners.unavailable")}</Alert> : !list.length ? <EmptyState title={t("admin.practitioners.empty")} /> : (
        <div className="space-y-3">{list.map((p) => (
          <Card key={p.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{p.display_name}</p><span className="text-sm text-muted">{p.profession}{p.location_name ? ` · ${p.location_name}` : ""}</span>{p.is_demo && <Badge tone="sand">{t("common.simulation.demo")}</Badge>}<Badge>{p.verification_status}</Badge><span className="ml-auto text-xs text-muted">{formatDateTime(p.created_at, locale)}</span></div>
            {p.documents.length > 0 && <ul className="mt-2 text-sm text-muted">{p.documents.map((d) => <li key={d.id}>{d.document_kind}{d.registry_ref ? ` · ${d.registry_ref}` : ""} · {d.status}{d.notes ? ` — ${d.notes}` : ""}</li>)}</ul>}
            <ActionForm action={verifyPractitionerAction} className="mt-3 flex flex-wrap items-center gap-2">
              <input type="hidden" name="practitionerId" value={p.id} />
              <Input name="note" maxLength={500} placeholder={t("admin.practitioners.note")} aria-label={t("admin.practitioners.note")} className="h-9 max-w-xs" />
              <button type="submit" name="decision" value="verified" className="h-9 rounded-full bg-primary px-4 text-sm text-primary-foreground">{t("admin.practitioners.approve")}</button>
              <button type="submit" name="decision" value="rejected" className="h-9 rounded-full border border-border px-4 text-sm">{t("admin.practitioners.reject")}</button>
            </ActionForm>
          </Card>
        ))}</div>
      )}
    </>
  );
}
