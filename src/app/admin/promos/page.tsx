import { getI18n } from "@/i18n/server";
import { withUser } from "@/server/db";
import { Badge, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { guard } from "../guard";
import { createPromoAction, togglePromoAction } from "../actions";

export default async function PromosPage() {
  const { user } = await guard(["catalog.manage"], "/admin/promos");
  const { t } = await getI18n();
  const rows = await withUser(user.id, (tx) => tx<{ id: string; code: string; kind: string; value: number; redeemed_count: number; max_redemptions: number | null; valid_to: Date | null; active: boolean; universes: string[] | null }[]>`
    select id, code::text, kind, value, redeemed_count, max_redemptions, valid_to, active, universes from promo_codes order by active desc, code`);
  return (
    <>
      <PageHeader title={t("admin.promos.title")} />
      <Card className="divide-y divide-border">
        {rows.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="font-mono font-medium">{p.code}</span>
            <span className="flex-1 text-muted">{p.kind === "percent" ? `${p.value} %` : `${p.value / 100}`} · {t("admin.promos.redeemed")} {p.redeemed_count}{p.max_redemptions ? ` / ${p.max_redemptions}` : ""}{p.valid_to ? ` · ≤ ${p.valid_to.toISOString().slice(0, 10)}` : ""}{p.universes ? ` · ${p.universes.join(", ")}` : ""}</span>
            <Badge tone={p.active ? "success" : "neutral"}>{p.active ? t("admin.promos.active") : "—"}</Badge>
            <form action={togglePromoAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="active" value={p.active ? "0" : "1"} /><SubmitButton variant="secondary">{p.active ? t("admin.promos.disable") : t("admin.promos.enable")}</SubmitButton></form>
          </div>
        ))}
      </Card>
      <Card className="mt-6 p-5">
        <ActionForm action={createPromoAction} className="grid gap-3 md:grid-cols-3">
          <Field label={t("admin.promos.code")} htmlFor="code"><Input id="code" name="code" required pattern="[A-Za-z0-9_-]{3,30}" /></Field>
          <Field label={t("admin.promos.kind")} htmlFor="kind"><Select id="kind" name="kind"><option value="percent">{t("admin.promos.percent")}</option><option value="fixed">{t("admin.promos.fixed")}</option></Select></Field>
          <Field label={t("admin.promos.value")} htmlFor="value"><Input id="value" name="value" type="number" min={1} required /></Field>
          <Field label={t("admin.promos.max")} htmlFor="max"><Input id="max" name="max" type="number" min={1} /></Field>
          <Field label={t("admin.promos.validTo")} htmlFor="validTo"><Input id="validTo" name="validTo" type="date" /></Field>
          <Field label={t("admin.promos.universes")} htmlFor="universes"><Input id="universes" name="universes" placeholder="sleep,access" /></Field>
          <div className="md:col-span-3"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
