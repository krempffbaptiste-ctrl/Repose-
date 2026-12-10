import { getI18n } from "@/i18n/server";
import { withUser } from "@/server/db";
import { Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui/primitives";
import { SubmitButton } from "@/components/forms";
import { formatDateTime } from "@/lib/utils";
import { guard } from "../guard";
import { applicationStatusAction } from "../actions";

export default async function ApplicationsPage() {
  const { user } = await guard(["network.manage"], "/admin/applications");
  const { t, locale } = await getI18n();
  const rows = await withUser(user.id, (tx) => tx<{ id: string; kind: string; full_name: string; email: string; company: string | null; country: string | null; city: string | null; message: string | null; status: string; created_at: Date }[]>`
    select id, kind, full_name, email::text, company, country, city, message, status, created_at from applications order by (status = 'new') desc, created_at desc limit 200`);
  return (
    <>
      <PageHeader title={t("admin.applications.title")} />
      {!rows.length ? <EmptyState title={t("admin.applications.empty")} /> : (
        <div className="space-y-3">{rows.map((a) => (
          <Card key={a.id} className="p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="sage">{t(`admin.applications.kinds.${a.kind}`)}</Badge><p className="font-medium">{a.full_name}</p><a className="text-muted underline" href={`mailto:${a.email}`}>{a.email}</a><span className="ml-auto text-xs text-muted">{formatDateTime(a.created_at, locale)}</span></div>
            <p className="mt-1 text-muted">{[a.company, a.city, a.country].filter(Boolean).join(" · ")}</p>
            {a.message && <p className="mt-2 whitespace-pre-line">{a.message}</p>}
            <form action={applicationStatusAction} className="mt-3 flex items-center gap-2"><input type="hidden" name="id" value={a.id} />
              <Select name="status" defaultValue={a.status} className="h-9 w-44" aria-label={t("admin.applications.status")}>{["new", "reviewing", "accepted", "rejected"].map((s) => <option key={s} value={s}>{t(`admin.applications.statuses.${s}`)}</option>)}</Select>
              <SubmitButton variant="secondary">{t("common.actions.save")}</SubmitButton></form>
          </Card>
        ))}</div>
      )}
    </>
  );
}
