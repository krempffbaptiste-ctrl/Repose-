import { redirect } from "next/navigation";
import { requirePerm } from "@/server/auth";
import { dashboard, MIN_GROUP } from "@/server/analytics";
import { scopedUnits } from "@/server/org";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { btn, Card, Empty, Field, PageHeader, UnitSelect } from "@/components/ui";
import { addDays, addMonths, hm, isIsoDate, monthStart, today } from "@/lib/time";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ unit?: string; from?: string; to?: string }> }) {
  const u = await requirePerm("analytics.read"); const { t } = await getI18n(); const sp = await searchParams;
  const units = await scopedUnits(u, "analytics.read"); const unitId = units.some((x) => x.id === sp.unit) ? sp.unit! : units[0]!.id;
  const from = isIsoDate(sp.from) ? sp.from : monthStart(today(u.timezone)), to = isIsoDate(sp.to) && sp.to >= from ? sp.to : addDays(addMonths(from, 1), -1);
  const d = await dashboard(u, unitId, from, to).catch(() => null);
  if (!d) redirect("/forbidden");
  const stats: [Key, string | number][] = [["dash.headcount", d.headcount], ["dash.hires", d.hires], ["dash.departures", d.departures], ["dash.fixed_term", d.fixed_term], ["dash.worked", hm(d.worked)], ["dash.planned", hm(d.planned)], ["dash.absence", d.absence_days === null ? "—" : d.absence_days], ["dash.open_shifts", d.open_shifts], ["dash.pending_leave", d.pending_leave]];
  const bars = (rows: { label: string; n: number }[]) => { const max = Math.max(1, ...rows.map((r) => r.n)); return rows.length ? <ul className="space-y-3">{rows.map((r) => <li key={r.label}><div className="flex justify-between gap-3 text-sm"><span>{r.label}</span><span className="tnum font-semibold">{r.n}</span></div><div className="mt-1 h-2 rounded-full bg-canvas"><div className="h-2 rounded-full bg-sky" style={{ width: `${(r.n / max) * 100}%` }} /></div></li>)}</ul> : <Empty>{t("dash.no_sub")}</Empty>; };
  return <>
    <PageHeader title={t("nav.dashboard")} sub={t("dash.sub", { min: MIN_GROUP })} />
    <form className="mb-5 flex flex-wrap items-end gap-3"><Field label={t("emp.unit")} className="w-full sm:w-72"><UnitSelect units={units} value={unitId} /></Field><Field label={t("ui.from")}><input className="field" type="date" name="from" defaultValue={from} /></Field><Field label={t("ui.to")}><input className="field" type="date" name="to" defaultValue={to} /></Field><button className={btn("ghost")}>{t("ui.show")}</button></form>
    <Card><dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">{stats.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{t(k)}</dt><dd className="tnum mt-1 text-2xl font-semibold">{v}</dd></div>)}</dl></Card>
    <div className="mt-4 grid gap-4 lg:grid-cols-2"><Card title={t("dash.by_unit")}>{bars(d.byUnit.map((x) => ({ label: x.name, n: x.n })))}</Card><Card title={t("dash.by_job")}>{bars(d.byJob.map((x) => ({ label: t(`job.${x.job_family}` as Key), n: x.n })))}</Card></div>
  </>;
}
