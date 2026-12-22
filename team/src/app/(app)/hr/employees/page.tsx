import Link from "next/link";
import { requirePerm } from "@/server/auth";
import { listEmployees, PAGE } from "@/server/employees";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { Badge, btn, Card, Empty, Field, PageHeader, Table, Td, UnitSelect } from "@/components/ui";
import { fmtDate } from "@/lib/time";

export default async function Employees({ searchParams }: { searchParams: Promise<{ q?: string; unit?: string; status?: string; page?: string }> }) {
  const u = await requirePerm("employees.read"); const { t, locale } = await getI18n(); const sp = await searchParams;
  const units = await scopedUnits(u, "employees.read"); const unit = units.some((x) => x.id === sp.unit) ? sp.unit! : null; const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const { rows, total } = await listEmployees(u, { q: sp.q?.slice(0, 80), unit, status: sp.status, page });
  const q = (p: number) => `/hr/employees?${new URLSearchParams({ q: sp.q ?? "", unit: unit ?? "", status: sp.status ?? "", page: String(p) })}`;
  const manage = u.perms.has("employees.manage");
  return <>
    <PageHeader title={t("nav.employees")} sub={t("hr.count", { count: total })}>{manage && <><a href="/api/export/employees" className={btn("ghost")}>{t("ui.export_csv")}</a><Link href="/hr/employees/new" className={btn()}>{t("hr.hire")}</Link></>}</PageHeader>
    <form className="mb-4 flex flex-wrap items-end gap-3"><Field label={t("ui.search")} className="w-full sm:w-64"><input className="field" type="search" name="q" defaultValue={sp.q} placeholder={t("hr.search_hint")} /></Field><Field label={t("emp.unit")} className="w-full sm:w-64"><UnitSelect units={units} value={unit} empty={t("ui.all")} /></Field><Field label={t("ui.status")}><select name="status" className="field" defaultValue={sp.status ?? ""}><option value="">{t("emp.status.active")}</option><option value="departed">{t("emp.status.departed")}</option><option value="all">{t("ui.all")}</option></select></Field><button className={btn("ghost")}>{t("ui.show")}</button></form>
    <Card>{rows.length ? <Table label={t("nav.employees")} head={[t("ui.name"), t("emp.number"), t("emp.job"), t("emp.unit"), t("emp.manager"), t("emp.hire_date"), t("ui.status")]}>{rows.map((e) => <tr key={e.id}><Td><Link href={`/hr/employees/${e.id}`} className="font-medium text-sky underline-offset-2 hover:underline">{e.last_name} {e.first_name}</Link></Td><Td className="tnum whitespace-nowrap">{e.employee_number}</Td><Td>{e.job_title}</Td><Td>{e.unit_name}</Td><Td>{e.manager_name ?? "—"}</Td><Td>{fmtDate(e.hire_date, locale)}</Td><Td><Badge tone={e.status === "active" ? "ok" : "neutral"}>{t(`emp.status.${e.status}` as Key)}</Badge></Td></tr>)}</Table> : <Empty>{t("emp.none")}</Empty>}
      {total > PAGE && <div className="mt-4 flex items-center justify-between text-sm">{page > 1 ? <Link className={btn("ghost")} href={q(page - 1)}>{t("ui.previous")}</Link> : <span />}<span>{t("ui.page", { page, pages: Math.ceil(total / PAGE) })}</span>{page * PAGE < total ? <Link className={btn("ghost")} href={q(page + 1)}>{t("ui.next")}</Link> : <span />}</div>}</Card>
  </>;
}
