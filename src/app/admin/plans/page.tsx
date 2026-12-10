import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";
import { Card, Field, Input, PageHeader } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { tr } from "@/lib/utils";
import { guard } from "../guard";
import { updatePlanAction } from "../actions";

export default async function PlansPage() {
  await guard(["catalog.manage"], "/admin/plans");
  const { t, locale } = await getI18n();
  const plans = await sql<{ id: string; key: string; name: Record<string, string>; audience: string; price_cents: number; monthly_credit_cents: number; discount_pct: number; is_hypothesis: boolean; active: boolean; included_access: Record<string, { per_month: number }> }[]>`
    select id, key, name, audience, price_cents, monthly_credit_cents, discount_pct, is_hypothesis, active, included_access from membership_plans order by sort_order`;
  return (
    <>
      <PageHeader title={t("admin.plans.title")} description={t("admin.plans.intro")} />
      <div className="space-y-4">
        {plans.map((p) => (
          <Card key={p.id} className="p-5">
            <p className="font-display text-xl">{tr(p.name, locale)} <span className="text-sm text-muted">({p.key} · {p.audience})</span></p>
            <p className="mt-1 text-xs text-muted">{Object.entries(p.included_access).map(([k, v]) => `${t(`access.kind.${k}`)} ≤ ${v.per_month}/mo`).join(" · ")}</p>
            <ActionForm action={updatePlanAction} className="mt-3 grid items-end gap-3 md:grid-cols-6">
              <input type="hidden" name="id" value={p.id} />
              <Field label={t("admin.plans.price")} htmlFor={`price-${p.id}`}><Input id={`price-${p.id}`} name="price" type="number" min={0} defaultValue={p.price_cents} /></Field>
              <Field label={t("admin.plans.credit")} htmlFor={`credit-${p.id}`}><Input id={`credit-${p.id}`} name="credit" type="number" min={0} defaultValue={p.monthly_credit_cents} /></Field>
              <Field label={t("admin.plans.discount")} htmlFor={`disc-${p.id}`}><Input id={`disc-${p.id}`} name="discount" type="number" min={0} max={100} defaultValue={p.discount_pct} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="hypothesis" defaultChecked={p.is_hypothesis} className="h-4 w-4" />{t("admin.plans.hypothesis")}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4" />{t("admin.plans.active")}</label>
              <SubmitButton variant="secondary">{t("common.actions.save")}</SubmitButton>
            </ActionForm>
          </Card>
        ))}
      </div>
    </>
  );
}
