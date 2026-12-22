import { requirePerm } from "@/server/auth";
import { integrations } from "@/server/env";
import { getI18n } from "@/i18n/server";
import { ImportForm } from "@/components/import-form";
import { btn, Card, PageHeader } from "@/components/ui";
import { IMPORT_TEMPLATE_HEAD } from "@/lib/import";

export default async function Import() {
  await requirePerm("employees.manage"); const { t } = await getI18n();
  return <><PageHeader title={t("nav.import")} sub={t("imp.sub")}><a className={btn("ghost")} href="/api/export/import-template">{t("imp.template")}</a></PageHeader>
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]"><Card><ImportForm canInvite={integrations.email} /></Card>
      <Card title={t("imp.columns")} className="self-start"><ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">{IMPORT_TEMPLATE_HEAD.map((c) => <li key={c}>{c}</li>)}</ul><p className="mt-3 text-sm text-muted">{t("imp.columns_hint")}</p></Card></div></>;
}
