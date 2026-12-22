import { requireUser } from "@/server/auth";
import { LIBRARY_CATEGORIES, myDocuments, PERSONAL_CATEGORIES } from "@/server/documents";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { DocList } from "@/components/doc-list";
import { ActionForm } from "@/components/forms";
import { Card, Check, Field, PageHeader, UnitSelect } from "@/components/ui";
import { uploadAction } from "../../actions";

export default async function Documents() {
  const u = await requireUser(); const { t, locale } = await getI18n();
  const publish = u.perms.has("library.publish");
  const [d, units] = await Promise.all([myDocuments(u), publish ? scopedUnits(u, "library.publish") : []]);
  const file = <Field label={t("doc.file")} hint={t("doc.file_hint")}><input className="field" type="file" name="file" accept="application/pdf,image/png,image/jpeg" required /></Field>;
  return <>
    <PageHeader title={t("nav.documents")} sub={t("doc.sub")} />
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4"><Card title={t("doc.personal")}><DocList docs={d.personal} t={t} locale={locale} /></Card>
        {u.employeeId && <Card title={t("doc.send")}><p className="text-sm text-muted">{t("doc.send_text")}</p><ActionForm action={uploadAction} submit={t("ui.send")} resetOnOk hidden={{ employeeId: u.employeeId }} className="mt-3 space-y-3"><Field label={t("doc.category")}><select name="category" className="field">{PERSONAL_CATEGORIES.map((c) => <option key={c} value={c}>{t(`doc.cat.${c}` as Key)}</option>)}</select></Field><Field label={t("ui.title")}><input className="field" name="title" maxLength={160} required /></Field>{file}</ActionForm></Card>}</div>
      <div className="space-y-4"><Card title={t("doc.library")}><DocList docs={d.library} t={t} locale={locale} ack archive={publish} /></Card>
        {publish && <Card title={t("doc.publish")}><ActionForm action={uploadAction} submit={t("doc.publish")} resetOnOk className="space-y-3"><Field label={t("msg.audience")} hint={t("msg.audience_hint")}><UnitSelect units={units} name="unitId" value={units[0]?.id} required /></Field><Field label={t("doc.category")}><select name="category" className="field">{LIBRARY_CATEGORIES.map((c) => <option key={c} value={c}>{t(`doc.cat.${c}` as Key)}</option>)}</select></Field><Field label={t("ui.title")}><input className="field" name="title" maxLength={160} required /></Field>{file}<Check name="requiresAck" label={t("doc.require_ack")} /></ActionForm></Card>}</div>
    </div>
  </>;
}
