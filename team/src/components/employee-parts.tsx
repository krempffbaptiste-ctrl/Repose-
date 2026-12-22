import type { EmployeeFile } from "@/server/employees";
import type { Key, T } from "@/i18n";
import { hasKey } from "@/i18n";
import { fmtDate, hm } from "@/lib/time";
import { Badge, Empty, Field } from "./ui";

export function PrivateFields({ p, t }: { p: EmployeeFile["private"]; t: T }) {
  return <div className="grid gap-3 sm:grid-cols-2"><Field label={t("emp.birth_date")}><input className="field" type="date" name="birthDate" defaultValue={p?.birth_date ?? ""} /></Field><Field label={t("emp.personal_phone")}><input className="field" type="tel" name="personalPhone" maxLength={40} defaultValue={p?.personal_phone ?? ""} /></Field>
    <Field label={t("emp.personal_email")} className="sm:col-span-2"><input className="field" type="email" name="personalEmail" defaultValue={p?.personal_email ?? ""} /></Field><Field label={t("emp.address")} className="sm:col-span-2"><input className="field" name="address" maxLength={300} defaultValue={p?.address ?? ""} /></Field><Field label={t("emp.emergency")} className="sm:col-span-2"><input className="field" name="emergencyContact" maxLength={200} defaultValue={p?.emergency_contact ?? ""} /></Field></div>;
}
export function ContractsTable({ rows, t, locale }: { rows: EmployeeFile["contracts"]; t: T; locale: string }) {
  if (!rows.length) return <Empty>{t("emp.no_contract")}</Empty>;
  return <ul className="divide-y divide-line text-sm">{rows.map((c) => <li key={c.id} className="py-2.5"><p className="font-medium">{t(`contract.${c.type}` as Key)} · {c.job_title} {c.kind === "amendment" && <Badge tone="info">{t("contract.amendment")}</Badge>}</p><p className="text-muted">{fmtDate(c.start_date, locale)} → {c.end_date ? fmtDate(c.end_date, locale) : t("contract.no_end")} · {t("contract.weekly", { time: hm(c.weekly_minutes) })}{c.trial_end_date && ` · ${t("contract.trial", { date: fmtDate(c.trial_end_date, locale) })}`}</p>{c.note && <p>{c.note}</p>}</li>)}</ul>;
}
export function EventsList({ rows, t, locale }: { rows: EmployeeFile["events"]; t: T; locale: string }) {
  if (!rows.length) return <Empty>{t("emp.no_history")}</Empty>;
  return <ol className="space-y-3 border-l-2 border-line pl-4 text-sm">{rows.map((e) => { const reason = `departure.${e.data.reason}`; return <li key={e.id}><p className="font-medium">{t(`event.${e.kind}` as Key)}</p><p className="text-muted">{fmtDate(e.effective_on, locale)}{e.data.from && e.data.to && ` · ${e.data.from} → ${e.data.to}`}{e.data.job && ` · ${e.data.job}`}{hasKey(reason) && ` · ${t(reason)}`}</p></li>; })}</ol>;
}
