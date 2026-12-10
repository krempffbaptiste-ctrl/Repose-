import { getI18n } from "@/i18n/server";
import { permittedLocationIds } from "@/server/auth";
import { sql } from "@/server/db";
import { Badge, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatMoney, tr } from "@/lib/utils";
import { guard } from "../guard";
import { createPriceRuleAction, deactivatePriceRuleAction } from "../actions";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user } = await guard(["catalog.manage"], "/admin/catalog");
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const ids = await permittedLocationIds(user.id, "catalog.manage");
  const locs = await sql<{ id: string; name: string; currency: string }[]>`select id, name, currency from locations where id = any(${ids}::uuid[]) order by name`;
  const loc = sp.loc && ids.includes(sp.loc) ? sp.loc : null;
  const services = await sql<{ id: string; name: Record<string, string>; key: string }[]>`select id, name, key from services where active order by sort_order`;
  const rules = await sql<{ id: string; service: Record<string, string>; location: string | null; resource_category: string | null; duration_min: number | null; unit: string; amount_cents: number; currency: string; days_of_week: number[] | null; start_time: string | null; end_time: string | null; priority: number; is_hypothesis: boolean }[]>`
    select r.id, s.name as service, l.name as location, r.resource_category, r.duration_min, r.unit, r.amount_cents, r.currency, r.days_of_week, r.start_time::text, r.end_time::text, r.priority, r.is_hypothesis
    from price_rules r join services s on s.id = r.service_id left join locations l on l.id = r.location_id
    where r.active and (${loc}::uuid is null and (r.location_id is null or r.location_id = any(${ids}::uuid[])) or r.location_id = ${loc}::uuid)
    order by s.sort_order, l.name nulls first, r.priority desc, r.duration_min nulls first limit 300`;
  return (
    <>
      <PageHeader title={t("admin.catalog.title")} description={t("admin.catalog.intro")} />
      <form method="get" className="mb-4 flex items-end gap-2"><label className="text-sm">{t("admin.filters.location")}<Select name="loc" defaultValue={loc ?? ""} className="mt-1"><option value="">{t("admin.filters.allLocations")}</option>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></label><SubmitButton variant="secondary">{t("admin.filters.apply")}</SubmitButton></form>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border text-left text-muted"><th className="p-3">{t("admin.catalog.service")}</th><th className="p-3">{t("admin.catalog.location")}</th><th className="p-3">{t("admin.locations.category")}</th><th className="p-3">{t("admin.catalog.duration")}</th><th className="p-3">{t("admin.catalog.window")}</th><th className="p-3 text-right">{t("common.labels.price")}</th><th className="p-3">{t("admin.catalog.priority")}</th><th className="p-3" /></tr></thead>
          <tbody>{rules.map((r) => (
            <tr key={r.id} className="border-b border-border last:border-0">
              <td className="p-3">{tr(r.service, locale)}</td><td className="p-3">{r.location ?? <Badge>{t("admin.catalog.network")}</Badge>}</td><td className="p-3">{r.resource_category ?? "—"}</td><td className="p-3">{r.duration_min ?? "—"}</td>
              <td className="p-3 text-xs">{r.days_of_week?.join(",") ?? ""} {r.start_time ? `${r.start_time.slice(0, 5)}–${r.end_time?.slice(0, 5)}` : ""}</td>
              <td className="p-3 text-right tabular-nums">{formatMoney(r.amount_cents, r.currency, locale)} <span className="text-xs text-muted">{t(`admin.catalog.units.${r.unit}`)}</span>{r.is_hypothesis && <Badge tone="sand" className="ml-1">{t("admin.catalog.hypothesis")}</Badge>}</td>
              <td className="p-3">{r.priority}</td>
              <td className="p-3"><form action={deactivatePriceRuleAction}><input type="hidden" name="id" value={r.id} /><SubmitButton variant="secondary">{t("admin.catalog.deactivate")}</SubmitButton></form></td>
            </tr>))}</tbody>
        </table>
      </Card>
      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl">{t("admin.catalog.add")}</h2>
        <ActionForm action={createPriceRuleAction} className="mt-4 grid gap-3 md:grid-cols-3">
          <Field label={t("admin.catalog.service")} htmlFor="serviceId"><Select id="serviceId" name="serviceId">{services.map((s) => <option key={s.id} value={s.id}>{tr(s.name, locale)}</option>)}</Select></Field>
          <Field label={t("admin.catalog.location")} htmlFor="locationId"><Select id="locationId" name="locationId" defaultValue={loc ?? ""}><option value="">{t("admin.catalog.network")}</option>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></Field>
          <Field label={t("admin.catalog.category")} htmlFor="category"><Input id="category" name="category" maxLength={30} /></Field>
          <Field label={t("admin.catalog.duration")} htmlFor="duration"><Input id="duration" name="duration" type="number" min={1} max={1440} /></Field>
          <Field label={t("admin.catalog.unit")} htmlFor="unit"><Select id="unit" name="unit">{["per_booking", "per_hour", "per_unit"].map((u) => <option key={u} value={u}>{t(`admin.catalog.units.${u}`)}</option>)}</Select></Field>
          <Field label={t("admin.catalog.amount")} htmlFor="amount"><Input id="amount" name="amount" inputMode="decimal" required pattern="[0-9]+([.,][0-9]{1,2})?" /></Field>
          <Field label={t("admin.catalog.currency")} htmlFor="currency"><Input id="currency" name="currency" defaultValue="EUR" maxLength={3} /></Field>
          <Field label={t("admin.catalog.days")} htmlFor="days"><Input id="days" name="days" placeholder="1,2,3,4,5" maxLength={20} /></Field>
          <Field label={t("admin.catalog.priority")} htmlFor="priority"><Input id="priority" name="priority" type="number" min={0} max={100} defaultValue={0} /></Field>
          <Field label={t("admin.catalog.start")} htmlFor="start"><Input id="start" name="start" type="time" /></Field>
          <Field label={t("admin.catalog.end")} htmlFor="end"><Input id="end" name="end" type="time" /></Field>
          <div className="md:col-span-3"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
