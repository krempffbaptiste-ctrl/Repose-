import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { analyticsScope, kpis } from "@/server/admin";
import { sql } from "@/server/db";
import { Alert, Badge, Card, EmptyState, PageHeader, Select } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { BarList, ColumnChart, Stat } from "@/components/admin/charts";
import { MapLoader } from "@/components/map/map-loader";
import { SimulationBadge } from "@/components/simulation-badge";
import { UNIVERSES } from "@/lib/universes";
import { formatMoney, tr } from "@/lib/utils";
import { parseFilters, type FilterSP } from "./filters";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<FilterSP> }) {
  const user = await requireUser("/admin");
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const f = parseFilters(sp);
  const scope = await analyticsScope(user.id);
  if (!scope.length) return <><PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.title")} /><EmptyState title={t("admin.noScope")} /></>;
  const [data, locs] = await Promise.all([
    kpis(user.id, f),
    sql<{ id: string; name: string; slug: string; lat: number; lng: number; status: string; city: string; is_demo: boolean }[]>`select id, name, slug, lat, lng, status, city, is_demo from locations where id = any(${scope}::uuid[]) order by name`,
  ]);
  if (!data) return null;
  const m = (v: number) => formatMoney(v, data.currency, locale);
  const qs = new URLSearchParams({ period: f.period, ...(f.locationId ? { loc: f.locationId } : {}), ...(f.universe ? { universe: f.universe } : {}) }).toString();
  const tableLabels = (a: string, b: string): [string, string, string] => [t("admin.charts.table"), a, b];
  return (
    <>
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.title")} description={t("admin.scopeNote", { n: data.scopeSize })} />
      <form className="mb-6 flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">{t("admin.filters.period")}<Select name="period" defaultValue={f.period} className="mt-1">{["d7", "d30", "d90"].map((p) => <option key={p} value={p}>{t(`admin.filters.${p}`)}</option>)}</Select></label>
        <label className="text-sm">{t("admin.filters.location")}<Select name="loc" defaultValue={f.locationId ?? ""} className="mt-1"><option value="">{t("admin.filters.allLocations")}</option>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></label>
        <label className="text-sm">{t("admin.filters.universe")}<Select name="universe" defaultValue={f.universe ?? ""} className="mt-1"><option value="">{t("admin.filters.allUniverses")}</option>{UNIVERSES.map((u) => <option key={u.key} value={u.key}>{t(`common.universes.${u.key}`)}</option>)}</Select></label>
        <Button type="submit" variant="secondary">{t("admin.filters.apply")}</Button>
        <a href={`/admin/export/bookings?${qs}`} className={buttonVariants({ variant: "ghost" })} download>{t("admin.filters.export")}</a>
      </form>
      <div className="mb-4 flex items-center gap-2"><SimulationBadge label={t("common.simulation.payment")} /></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("admin.kpi.revenue")} value={data.money.length ? m(data.money[0]!.revenue) : m(0)} hint={data.money.slice(1).map((x) => formatMoney(x.revenue, x.currency, locale)).join(" · ") || undefined} />
        <Stat label={t("admin.kpi.refunded")} value={data.money.length ? m(data.money[0]!.refunded) : m(0)} />
        <Stat label={t("admin.kpi.bookings")} value={String(data.bookings)} />
        <Stat label={t("admin.kpi.cancelled")} value={String(data.cancelled)} />
        <Stat label={t("admin.kpi.occupancy")} value={data.occupancy == null ? t("admin.kpi.none") : `${Math.round(data.occupancy * 1000) / 10} %`} hint={t("admin.kpi.occupancyHint")} />
        <Stat label={t("admin.kpi.incidents")} value={String(data.incidents)} />
        <Stat label={t("admin.kpi.rating")} value={data.rating == null ? t("admin.kpi.none") : `${data.rating.toFixed(1)} / 5`} hint={t("admin.kpi.reviews", { n: data.reviews })} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <ColumnChart title={`${t("admin.charts.daily")} (${data.currency})`} caption={t("admin.charts.dailyHint")} data={data.daily.map((d) => ({ label: d.day, value: d.revenue }))} format={m} tableLabels={tableLabels(t("admin.charts.day"), t("admin.charts.revenue"))} />
        {data.byService.length ? <BarList title={`${t("admin.charts.byService")} (${data.currency})`} data={data.byService.map((s) => ({ label: tr(s.name, locale), value: s.revenue, sub: `${s.items}` }))} format={m} tableLabels={tableLabels(t("admin.charts.service"), t("admin.charts.revenue"))} /> : <Card className="p-5"><p className="font-medium">{t("admin.charts.byService")}</p><p className="mt-2 text-sm text-muted">{t("admin.kpi.none")}</p></Card>}
      </div>
      <h2 className="mb-3 mt-8 font-display text-xl">{t("admin.locTable.title")}</h2>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-3">{t("admin.locTable.name")}</th><th className="p-3">{t("admin.locTable.status")}</th><th className="p-3 text-right">{t("admin.locTable.bookings")}</th><th className="p-3 text-right">{t("admin.locTable.openIncidents")}</th><th className="p-3 text-right">{t("admin.locTable.oos")}</th></tr></thead>
          <tbody>{data.byLocation.map((l) => <tr key={l.id} className="border-b border-border last:border-0"><td className="p-3"><Link className="underline-offset-4 hover:underline" href={`/admin?${new URLSearchParams({ period: f.period, loc: l.id })}`}>{l.name}</Link></td><td className="p-3"><Badge tone={l.status === "demo" ? "sand" : "sage"}>{t(`common.locationStatus.${l.status}`)}</Badge></td><td className="p-3 text-right tabular-nums">{l.bookings}</td><td className="p-3 text-right tabular-nums">{l.incidents_open}</td><td className="p-3 text-right tabular-nums">{l.out_of_service}</td></tr>)}</tbody>
        </table>
      </Card>
      <h2 className="mb-3 mt-8 font-display text-xl">{t("admin.map")}</h2>
      <MapLoader height={360} ariaLabel={t("admin.map")} points={locs.map((l) => ({ slug: l.slug, name: l.name, lat: l.lat, lng: l.lng, status: l.status, statusLabel: t(`common.locationStatus.${l.status}`), city: l.city, isDemo: l.is_demo }))} />
      {locs.some((l) => l.is_demo) && <div className="mt-4"><Alert>{t("common.simulation.demo")}</Alert></div>}
    </>
  );
}
