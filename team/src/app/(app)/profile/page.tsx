import { requireUser } from "@/server/auth";
import { employeeFile, getEmployee, managerOptions } from "@/server/employees";
import { myRoles } from "@/server/admin";
import { getI18n } from "@/i18n/server";
import { LOCALES, type Key } from "@/i18n";
import { ActionForm } from "@/components/forms";
import { ContractsTable, EventsList, PrivateFields } from "@/components/employee-parts";
import { Badge, btn, Card, Dl, Field, PageHeader, Tabs } from "@/components/ui";
import { addDays, fmtDate, fmtInstant, today } from "@/lib/time";
import { delegateAction, localeAction, pinAction, revokeRoleAction, savePrivateAction } from "../../actions";

export default async function Profile() {
  const u = await requireUser(); const { t, locale } = await getI18n();
  const [e, f, roles] = await Promise.all([u.employeeId ? getEmployee(u, u.employeeId) : null, u.employeeId ? employeeFile(u, u.employeeId) : null, myRoles(u)]);
  const delegable = roles.mine.filter((r) => !r.expires_at && !["founder", "hr_manager", "payroll_manager", "employee", "security_agent", "seller", "mediator"].includes(r.role_key));
  const people = delegable.length ? (await managerOptions(u)).filter((p) => p.id !== u.employeeId) : [];
  return <>
    <PageHeader title={`${u.firstName} ${u.lastName}`} sub={u.email} />
    <Tabs label={t("nav.profile")} items={[{ href: "/profile", label: t("profile.file"), active: true }, { href: "/profile/security", label: t("security.title"), active: false }]} />
    <div className="grid gap-4 lg:grid-cols-2">
      {e && <Card title={t("home.my_file")}><Dl items={[[t("emp.number"), e.employee_number], [t("emp.job"), e.job_title], [t("emp.unit"), e.unit_name], [t("emp.hire_date"), fmtDate(e.hire_date, locale)], [t("emp.work_email"), e.work_email], [t("emp.work_phone"), e.work_phone]]} /></Card>}
      <Card title={t("profile.language")}><form action={localeAction} className="flex gap-2">{LOCALES.map((l) => <button key={l} name="locale" value={l} aria-pressed={l === locale} className={btn(l === locale ? "primary" : "ghost")}>{t(`lang.${l}` as Key)}</button>)}</form>
        <h3 className="mt-5 text-sm font-semibold">{t("profile.pin")}</h3><p className="text-sm text-muted">{t("profile.pin_text")}</p>{u.employeeId && <ActionForm action={pinAction} submit={t("ui.save")} variant="ghost" resetOnOk className="mt-2"><Field label={t("profile.new_pin")}><input className="field tnum" name="pin" type="password" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" required /></Field></ActionForm>}</Card>
      {f && <Card title={t("emp.private")}><p className="mb-3 text-sm text-muted">{t("profile.private_text")}</p><ActionForm action={savePrivateAction} submit={t("ui.save")} hidden={{ employeeId: u.employeeId! }}><PrivateFields p={f.private} t={t} /></ActionForm></Card>}
      {f && <Card title={t("emp.contracts")}><ContractsTable rows={f.contracts} t={t} locale={locale} /></Card>}
      <Card title={t("profile.roles")}><ul className="space-y-2 text-sm">{roles.mine.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-2"><span className="font-medium">{t(`role.${r.role_key}` as Key)}</span><span className="text-muted">{r.unit}</span>{r.expires_at && <Badge tone="warn">{t("profile.until", { date: fmtInstant(r.expires_at, locale, u.timezone, { dateStyle: "medium" }) })}</Badge>}</li>)}</ul>
        {roles.delegated.length > 0 && <><h3 className="mt-4 text-sm font-semibold">{t("profile.delegated")}</h3><ul className="mt-1 text-sm">{roles.delegated.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-1"><span>{t(`role.${r.role_key}` as Key)} → {r.name} · {fmtInstant(r.expires_at, locale, u.timezone, { dateStyle: "medium" })}</span><ActionForm inline action={revokeRoleAction} submit={t("ui.revoke")} variant="danger" hidden={{ id: r.id }} /></li>)}</ul></>}
        {delegable.length > 0 && people.length > 0 && <details className="mt-3"><summary className="flex min-h-11 cursor-pointer items-center text-sm text-sky underline">{t("profile.delegate")}</summary><p className="text-sm text-muted">{t("profile.delegate_text")}</p><ActionForm action={delegateAction} submit={t("profile.delegate")} className="mt-2 space-y-3"><Field label={t("profile.role")}><select name="assignment" className="field">{delegable.map((r) => <option key={r.id} value={r.id}>{t(`role.${r.role_key}` as Key)} — {r.unit}</option>)}</select></Field><Field label={t("profile.delegate_to")}><select name="employee" className="field" required>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label={t("ui.until")}><input className="field" type="date" name="until" min={today(u.timezone)} max={addDays(today(u.timezone), 58)} required /></Field></ActionForm></details>}</Card>
      {f && <Card title={t("emp.history")}><EventsList rows={f.events} t={t} locale={locale} /></Card>}
      <Card title={t("profile.data")}><p className="text-sm text-muted">{t("profile.data_text")}</p><a href="/api/export/my-data" className={`${btn("ghost")} mt-3`}>{t("profile.data_export")}</a></Card>
    </div>
  </>;
}
