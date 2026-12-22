import { requirePerm } from "@/server/auth";
import { CONTRACT_TYPES, JOB_FAMILIES, managerOptions } from "@/server/employees";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { Card, Field, PageHeader, UnitSelect } from "@/components/ui";
import { today } from "@/lib/time";
import { hireAction } from "../../../../actions";

export default async function Hire() {
  const u = await requirePerm("employees.manage"); const { t } = await getI18n(); const [units, managers] = await Promise.all([scopedUnits(u, "employees.manage"), managerOptions(u)]);
  return <><PageHeader title={t("hr.hire")} sub={t("hr.hire_text")} /><Card><ActionForm action={hireAction} submit={t("hr.create")} resetOnOk><div className="grid gap-4 sm:grid-cols-2">
    <Field label={t("emp.first_name")}><input className="field" name="firstName" maxLength={80} required /></Field><Field label={t("emp.last_name")}><input className="field" name="lastName" maxLength={80} required /></Field>
    <Field label={t("emp.work_email")} hint={t("hr.email_hint")}><input className="field" type="email" name="workEmail" /></Field><Field label={t("emp.job")}><input className="field" name="jobTitle" maxLength={120} required /></Field>
    <Field label={t("emp.family")}><select name="jobFamily" className="field">{JOB_FAMILIES.map((j) => <option key={j} value={j}>{t(`job.${j}` as Key)}</option>)}</select></Field><Field label={t("emp.unit")}><UnitSelect units={units} name="unitId" empty="—" required /></Field>
    <Field label={t("emp.manager")}><select name="managerId" className="field"><option value="">—</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Field><Field label={t("emp.hire_date")}><input className="field" type="date" name="hireDate" defaultValue={today(u.timezone)} required /></Field>
    <Field label={t("emp.contract")}><select name="contractType" className="field">{CONTRACT_TYPES.map((c) => <option key={c} value={c}>{t(`contract.${c}` as Key)}</option>)}</select></Field><Field label={t("contract.end")} hint={t("contract.end_hint")}><input className="field" type="date" name="contractEnd" /></Field>
    <Field label={t("contract.weekly_hours")}><input className="field" type="number" name="weeklyHours" min={0} max={60} step="0.25" defaultValue={35} required /></Field><Field label={t("contract.trial_end")}><input className="field" type="date" name="trialEnd" /></Field></div></ActionForm></Card></>;
}
