import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminRates } from "@/server/connect/admin";
import { getSettings } from "@/server/connect/catalog";
import { addRateAction, settingsAction, toggleRateAction } from "../actions";
import { DataTable } from "../table";

export default async function AdminSettings() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.settings";
  const [s, rates] = await Promise.all([getSettings(), adminRates(u.id)]);
  const f = (n: string, label: string, v?: string | number | null, extra: object = {}) => <Field label={label} htmlFor={n}><Input id={n} name={n} defaultValue={v ?? ""} {...extra} /></Field>;
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <ActionForm key={JSON.stringify(s)} action={settingsAction} className="mt-6 space-y-6">
        <Card className="p-5"><h2 className="font-display text-xl">{t(`${k}.seller`)}</h2><p className="mb-4 mt-1 text-sm text-muted">{t(`${k}.sellerText`)}</p><div className="grid gap-4 sm:grid-cols-2">{f("sellerName", t(`${k}.sellerName`), s.seller_name, { maxLength: 200 })}{f("sellerAddress", t(`${k}.sellerAddress`), s.seller_address, { maxLength: 300 })}{f("sellerRegistration", t(`${k}.sellerRegistration`), s.seller_registration, { maxLength: 60 })}{f("sellerVat", t(`${k}.sellerVat`), s.seller_vat_number, { maxLength: 30 })}</div></Card>
        <Card className="space-y-4 p-5"><h2 className="font-display text-xl">{t(`${k}.sales`)}</h2>
          <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="terms" defaultChecked={s.terms_validated} className="h-4 w-4" />{t(`${k}.terms`)}</label>
          <div><label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="direct" defaultChecked={s.direct_orders_enabled} className="h-4 w-4" />{t(`${k}.direct`)}</label><p className="ml-6.5 text-xs text-muted">{t(`${k}.directHint`)}</p></div>
          <div className="grid gap-4 sm:grid-cols-3">{f("threshold", t(`${k}.threshold`), s.large_order_threshold, { type: "number", min: 2, max: 500, required: true })}{f("validity", t(`${k}.validity`), s.quote_validity_days, { type: "number", min: 1, max: 365, required: true })}{f("vat", t(`${k}.vat`), Math.round(s.vat_rate * 10000) / 100, { inputMode: "decimal", required: true })}</div></Card>
        <SubmitButton>{t("connectAdmin.save")}</SubmitButton>
      </ActionForm>
      <Card className="mt-10 p-5"><h2 className="font-display text-xl">{t(`${k}.rates`)}</h2><p className="mt-1 text-sm text-muted">{t(`${k}.ratesText`)}</p>
        <DataTable label={t(`${k}.rates`)} empty={t("connectAdmin.none")} head={[t(`${k}.carrier`), t(`${k}.country`), t(`${k}.prefix`), t(`${k}.base`), t(`${k}.perUnit`), t("connectAdmin.orders.status")]} rows={rates.map((r) => ({ key: r.id, cells: [r.carrier, r.country_code, r.postal_prefix || "—", formatMoney(r.base_cents, "EUR", locale), formatMoney(r.per_unit_cents, "EUR", locale), <span key="a" className="flex items-center gap-3"><Badge tone={r.active ? "success" : "neutral"}>{t(`${k}.${r.active ? "active" : "inactive"}`)}</Badge><ActionForm action={toggleRateAction}><input type="hidden" name="id" value={r.id} /><SubmitButton variant="secondary" className="h-8">{t(`${k}.${r.active ? "disable" : "enable"}`)}</SubmitButton></ActionForm></span>] }))} />
        <ActionForm action={addRateAction} className="mt-6 space-y-4"><div className="grid gap-4 sm:grid-cols-3">{f("carrier", t(`${k}.carrier`), "", { required: true, maxLength: 120 })}{f("country", t(`${k}.country`), "FR", { required: true, pattern: "[A-Za-z]{2}" })}{f("prefix", t(`${k}.prefix`), "", { maxLength: 8 })}{f("base", t(`${k}.base`), "", { required: true, inputMode: "decimal" })}{f("perUnit", t(`${k}.perUnit`), "", { required: true, inputMode: "decimal" })}</div><SubmitButton variant="secondary">{t(`${k}.add`)}</SubmitButton></ActionForm></Card>
    </>
  );
}
