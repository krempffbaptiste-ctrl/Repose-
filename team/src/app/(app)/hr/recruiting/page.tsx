import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { CONTRACT_TYPES } from "@/server/employees";
import { listJobs } from "@/server/recruiting";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Badge, Card, Empty, Field, PageHeader, UnitSelect } from "@/components/ui";
import { createJobAction } from "../../../actions";

export default async function Recruiting() {
  const u = await requirePerm("recruiting.manage"); const { t } = await getI18n(); const [jobs, units] = await Promise.all([listJobs(u), scopedUnits(u, "recruiting.manage")]);
  return <><PageHeader title={t("nav.recruiting")} sub={t("rec.sub")} /><div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
    <Card title={t("rec.jobs")}>{jobs.length ? <ul className="divide-y divide-line">{jobs.map((j) => <li key={j.id}><Link href={`/hr/recruiting/${j.id}`} className="flex min-h-14 items-center justify-between gap-3 py-2 hover:underline"><span><span className="block font-medium">{j.title}</span><span className="text-sm text-muted">{j.unit_name} · {t(`contract.${j.contract_type}` as Key)} · {t("rec.in_progress", { count: j.candidates })}</span></span><Badge tone={j.status === "open" ? "ok" : "neutral"}>{t(j.status === "open" ? "rec.open" : "rec.closed")}</Badge></Link></li>)}</ul> : <Empty>{t("rec.none")}</Empty>}</Card>
    <Card title={t("rec.new")} className="self-start"><ActionForm action={createJobAction} submit={t("rec.create")} resetOnOk className="space-y-3"><Field label={t("ui.title")}><input className="field" name="title" maxLength={160} required /></Field><Field label={t("emp.unit")}><UnitSelect units={units} name="unitId" empty="—" required /></Field><Field label={t("emp.contract")}><select name="contractType" className="field">{CONTRACT_TYPES.map((c) => <option key={c} value={c}>{t(`contract.${c}` as Key)}</option>)}</select></Field><Field label={t("rec.description")}><textarea className="field" name="description" rows={4} maxLength={5000} /></Field></ActionForm><p className="mt-3 text-xs text-muted">{t("rec.internal")}</p></Card></div></>;
}
