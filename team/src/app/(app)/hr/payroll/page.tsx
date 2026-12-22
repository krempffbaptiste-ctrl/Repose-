import { redirect } from "next/navigation";
import { requirePerm } from "@/server/auth";
import { payrollMonth } from "@/server/payroll";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { Badge, btn, Card, Empty, Field, Notice, PageHeader, Table, Td, UnitSelect } from "@/components/ui";
import { addMonths, fmtDate, hm, monthStart, today } from "@/lib/time";

export default async function Payroll({ searchParams }: { searchParams: Promise<{ unit?: string; month?: string }> }) {
  const u = await requirePerm("time.export"); const { t, locale } = await getI18n(); const sp = await searchParams; const units = await scopedUnits(u, "time.export"); if (!units.length) redirect("/forbidden");
  const unit = units.some((x) => x.id === sp.unit) ? sp.unit! : (units.find((x) => x.type === "establishment") ?? units[0])!.id;
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(sp.month ?? "") ? sp.month! : addMonths(monthStart(today(u.timezone)), -1).slice(0, 7);
  const rows = await payrollMonth(u, unit, month); const warn = rows.filter((r) => r.unapproved || r.incomplete).length; const money = (c: number, cur: string) => (c / 100).toLocaleString(locale, { style: "currency", currency: cur });
  return <><PageHeader title={t("nav.payroll")} sub={t("pay.sub")}><a className={btn("primary")} href={`/api/export/payroll?unit=${unit}&month=${month}`}>{t("pay.export")}</a></PageHeader>
    <form className="mb-4 flex flex-wrap items-end gap-3"><Field label={t("emp.unit")} className="w-full sm:w-72"><UnitSelect units={units} value={unit} /></Field><Field label={t("pay.month")}><input className="field" type="month" name="month" defaultValue={month} pattern="20[0-9]{2}-[0-9]{2}" required /></Field><button className={btn("ghost")}>{t("ui.show")}</button></form>
    {warn > 0 && <div className="mb-4"><Notice tone="warn">{t("pay.warning", { count: warn })}</Notice></div>}
    <Card>{rows.length ? <Table label={t("nav.payroll")} head={[t("plan.person"), t("clock.worked"), t("pay.night"), t("pay.sunday"), t("pay.holiday"), t("pay.absences"), t("pay.expenses"), t("pay.to_check")]}>{rows.slice(0, 200).map((r) => <tr key={r.id}><Td><span className="font-medium">{r.first_name} {r.last_name}</span><span className="block text-xs text-muted">{r.employee_number}</span></Td>{[r.worked, r.night, r.sunday, r.holiday].map((m, i) => <Td key={i} className="tnum">{m ? hm(m) : "—"}</Td>)}
      <Td className="text-xs">{r.absences.map((a, i) => <span key={i} className="block">{a.type ? t(`leave.type.${a.type}` as Key) : t("pay.masked")} {fmtDate(a.start, locale, { day: "numeric", month: "short" })}{a.end !== a.start && ` – ${fmtDate(a.end, locale, { day: "numeric", month: "short" })}`}</span>)}</Td><Td className="tnum">{r.expenses ? money(r.expenses, r.currency) : "—"}</Td>
      <Td>{r.incomplete > 0 && <Badge tone="bad">{t("pay.n_incomplete", { count: r.incomplete })}</Badge>} {r.unapproved > 0 && <Badge tone="warn">{t("pay.n_unapproved", { count: r.unapproved })}</Badge>}</Td></tr>)}</Table> : <Empty>{t("pay.none")}</Empty>}</Card>
    <p className="mt-3 text-xs text-muted">{t("pay.method")}</p></>;
}
