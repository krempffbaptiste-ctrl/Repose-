import { getI18n } from "@/i18n/server";
import { permittedLocationIds } from "@/server/auth";
import { sql, withUser } from "@/server/db";
import { Card, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatMoney } from "@/lib/utils";
import { guard } from "../guard";
import { addCostAction } from "../actions";

const CATS = ["rent", "staff", "energy", "cleaning", "maintenance", "consumables", "other"];

export default async function CostsPage() {
  const { user } = await guard(["finance.read"], "/admin/costs");
  const { t, locale } = await getI18n();
  const ids = await permittedLocationIds(user.id, "finance.read");
  const locs = await sql<{ id: string; name: string; currency: string }[]>`select id, name, currency from locations where id = any(${ids}::uuid[]) order by name`;
  const rows = await withUser(user.id, (tx) => tx<{ location: string; location_id: string; month: string; category: string; amount: number; currency: string }[]>`
    select l.name as location, l.id as location_id, to_char(c.period_month, 'YYYY-MM') as month, c.category, sum(c.amount_cents)::int as amount, c.currency
    from cost_entries c join locations l on l.id = c.location_id group by l.name, l.id, c.period_month, c.category, c.currency order by c.period_month desc, l.name, c.category limit 300`);
  // revenue per location-month, same currency, for the contribution view (aggregate only)
  const revenue = ids.length ? await sql<{ location_id: string; month: string; currency: string; revenue: number }[]>`
    select coalesce(b.location_id, o.location_id) as location_id, to_char(date_trunc('month', p.succeeded_at), 'YYYY-MM') as month, p.currency, sum(p.amount_cents - p.refunded_cents)::int as revenue
    from payments p left join bookings b on b.id = p.booking_id left join orders o on o.id = p.order_id
    where coalesce(b.location_id, o.location_id) = any(${ids}::uuid[]) and p.status in ('succeeded','partially_refunded','refunded') group by 1, 2, 3` : [];
  type Row = (typeof rows)[number];
  const groups = new Map<string, Row[]>();
  for (const r of rows) { const k = `${r.location_id}|${r.month}|${r.currency}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
  return (
    <>
      <PageHeader title={t("admin.costs.title")} description={t("admin.costs.intro")} />
      {!groups.size ? <EmptyState title={t("admin.costs.empty")} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {[...groups.entries()].map(([k, list]) => {
            const [locId, month, cur] = k.split("|") as [string, string, string];
            const total = list.reduce((s, r) => s + r.amount, 0);
            const rev = revenue.find((r) => r.location_id === locId && r.month === month && r.currency === cur)?.revenue ?? 0;
            return (
              <Card key={k} className="p-4 text-sm">
                <p className="font-medium">{list[0]!.location} · {month}</p>
                <ul className="mt-2 space-y-1">{list.map((r) => <li key={r.category} className="flex justify-between"><span>{t(`admin.costs.categories.${r.category}`)}</span><span className="tabular-nums">{formatMoney(r.amount, cur, locale)}</span></li>)}</ul>
                <p className="mt-2 flex justify-between border-t border-border pt-2 font-medium"><span>{t("admin.costs.total")}</span><span className="tabular-nums">{formatMoney(total, cur, locale)}</span></p>
                <p className="flex justify-between text-muted"><span>{t("admin.costs.revenue")}</span><span className="tabular-nums">{formatMoney(rev, cur, locale)}</span></p>
              </Card>
            );
          })}
        </div>
      )}
      <Card className="mt-6 p-5">
        <ActionForm action={addCostAction} className="grid gap-3 md:grid-cols-5">
          <Field label={t("admin.filters.location")} htmlFor="locationId"><Select id="locationId" name="locationId">{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></Field>
          <Field label={t("admin.costs.month")} htmlFor="month"><Input id="month" name="month" type="month" required defaultValue={new Date().toISOString().slice(0, 7)} /></Field>
          <Field label={t("admin.costs.category")} htmlFor="category"><Select id="category" name="category">{CATS.map((c) => <option key={c} value={c}>{t(`admin.costs.categories.${c}`)}</option>)}</Select></Field>
          <Field label={t("admin.costs.amount")} htmlFor="amount"><Input id="amount" name="amount" type="number" min={0} required /></Field>
          <Field label={t("admin.catalog.currency")} htmlFor="currency"><Input id="currency" name="currency" defaultValue="EUR" maxLength={3} /></Field>
          <div className="md:col-span-5"><SubmitButton>{t("admin.costs.add")}</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
