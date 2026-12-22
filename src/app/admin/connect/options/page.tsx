import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Card, Field, Input } from "@/components/ui/primitives";
import { requireUser } from "@/server/auth";
import { adminOptions, type AdminOption } from "@/server/connect/admin";
import { saveOptionAction } from "../actions";

export default async function AdminOptions() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.options", p = "connectAdmin.products";
  const rows = await adminOptions(u.id);
  const form = (o: AdminOption | null) => {
    const id = (n: string) => `${n}-${o?.id ?? "new"}`, eur = (c?: number | null) => (c === null || c === undefined ? "" : (c / 100).toFixed(2));
    const f = (n: string, label: string, v?: string, extra: object = {}) => <Field label={label} htmlFor={id(n)}><Input id={id(n)} name={n} defaultValue={v} {...extra} /></Field>;
    return (
      <ActionForm key={o ? JSON.stringify(o) : "new"} action={saveOptionAction} className="space-y-4">
        {o ? <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="key" value={o.key} /></> : f("key", t(`${k}.key`), "", { required: true, pattern: "[a-z0-9_]{2,60}" })}
        <div className="grid gap-4 sm:grid-cols-2">
          {f("nameFr", `${t(`${p}.name`)} (${t(`${p}.fr`)})`, o?.name.fr, { required: true, maxLength: 120 })}{f("nameEn", `${t(`${p}.name`)} (${t(`${p}.en`)})`, o?.name.en, { required: true, maxLength: 120 })}
          {f("descFr", `${t(`${p}.description`)} (${t(`${p}.fr`)})`, o?.description.fr, { maxLength: 400 })}{f("descEn", `${t(`${p}.description`)} (${t(`${p}.en`)})`, o?.description.en, { maxLength: 400 })}
          {f("purchase", t(`${p}.purchase`), eur(o?.purchase_price_cents), { inputMode: "decimal" })}{f("rental", t(`${p}.rental`), eur(o?.rental_price_cents), { inputMode: "decimal" })}
        </div>
        <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="published" defaultChecked={o?.published ?? true} className="h-4 w-4" />{t(`${k}.published`)}</label>
        <SubmitButton variant={o ? "secondary" : "primary"}>{t(o ? "connectAdmin.save" : `${k}.add`)}</SubmitButton>
      </ActionForm>
    );
  };
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1><p className="mt-2 text-muted">{t(`${k}.text`)}</p>
      <div className="mt-6 space-y-3">{rows.map((o) => <Card key={o.id} className="p-5"><details><summary className="cursor-pointer font-medium">{o.name[locale === "fr" ? "fr" : "en"]}</summary><div className="mt-5">{form(o)}</div></details></Card>)}</div>
      <Card className="mt-8 p-5"><h2 className="mb-4 font-display text-xl">{t(`${k}.add`)}</h2>{form(null)}</Card>
    </>
  );
}
