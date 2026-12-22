import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { requireUser } from "@/server/auth";
import { adminOptions, adminProducts } from "@/server/connect/admin";
import { saveProductAction } from "../../actions";

const euros = (c: number | null | undefined) => (c === null || c === undefined ? "" : (c / 100).toFixed(2));
export default async function AdminProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.products";
  const [products, options] = await Promise.all([adminProducts(u.id), adminOptions(u.id)]);
  const p = id === "new" ? null : products.find((x) => x.id === id);
  if (p === undefined) notFound();
  const check = (name: string, label: string, on: boolean, hint?: string) => <div><label className="flex items-center gap-2.5 text-sm font-medium"><input type="checkbox" name={name} defaultChecked={on} className="h-4 w-4" />{label}</label>{hint && <p className="ml-6.5 mt-0.5 text-xs text-muted">{hint}</p>}</div>;
  return (
    <>
      <h1 className="font-display text-3xl">{p ? p.name : t(`${k}.new`)}</h1>
      <ActionForm key={p ? JSON.stringify(p) : "new"} action={saveProductAction} className="mt-6 space-y-6">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t(`${k}.name`)} htmlFor="name"><Input id="name" name="name" required minLength={2} maxLength={120} defaultValue={p?.name} /></Field>
          <Field label={t(`${k}.slug`)} htmlFor="slug"><Input id="slug" name="slug" required pattern="[a-z0-9\-]{3,80}" defaultValue={p?.slug} /></Field>
          {(["Fr", "En"] as const).map((l) => <Field key={l} label={`${t(`${k}.tagline`)} (${t(`${k}.${l.toLowerCase()}`)})`} htmlFor={`tagline${l}`}><Input id={`tagline${l}`} name={`tagline${l}`} required maxLength={200} defaultValue={p?.tagline[l === "Fr" ? "fr" : "en"]} /></Field>)}
          {(["Fr", "En"] as const).map((l) => <Field key={l} label={`${t(`${k}.description`)} (${t(`${k}.${l.toLowerCase()}`)})`} htmlFor={`desc${l}`}><Textarea id={`desc${l}`} name={`desc${l}`} maxLength={3000} defaultValue={p?.description[l === "Fr" ? "fr" : "en"]} /></Field>)}
          <Field label={t(`${k}.status`)} htmlFor="status"><Select id="status" name="status" defaultValue={p?.status ?? "concept"}>{(["concept", "prototype", "available", "discontinued"] as const).map((s) => <option key={s} value={s}>{t(`connect.status.${s}`)}</option>)}</Select></Field>
          <Field label={t(`${k}.stock`)} htmlFor="stock" hint={t(`${k}.stockHint`)}><Input id="stock" name="stock" type="number" min={0} defaultValue={p?.stock_quantity ?? ""} /></Field>
          <Field label={t(`${k}.purchase`)} htmlFor="purchase"><Input id="purchase" name="purchase" inputMode="decimal" defaultValue={euros(p?.purchase_price_cents)} /></Field>
          <Field label={t(`${k}.rental`)} htmlFor="rental"><Input id="rental" name="rental" inputMode="decimal" defaultValue={euros(p?.rental_price_cents)} /></Field>
          <Field label={t(`${k}.order`)} htmlFor="sortOrder"><Input id="sortOrder" name="sortOrder" type="number" min={0} max={9999} defaultValue={(p as { sort_order?: number } | null)?.sort_order ?? 100} /></Field>
        </div>
        <div className="space-y-3">{check("published", t(`${k}.published`), p?.published ?? false)}{check("indicative", t(`${k}.indicative`), p?.price_indicative ?? true)}{check("orderable", t(`${k}.orderable`), p?.orderable ?? false, t(`${k}.orderableHint`))}</div>
        <Field label={t(`${k}.features`)} htmlFor="features" hint={t(`${k}.featuresHint`)}><Textarea id="features" name="features" className="min-h-44 font-mono text-sm" defaultValue={p?.features.map((f) => `${f.fr} | ${f.en} | ${f.state}`).join("\n")} /></Field>
        <Field label={t(`${k}.images`)} htmlFor="images" hint={t(`${k}.imagesHint`)}><Textarea id="images" name="images" className="font-mono text-sm" defaultValue={p?.images.map((i) => `${i.src} | ${i.alt.fr} | ${i.alt.en}`).join("\n")} /></Field>
        <fieldset><legend className="mb-2 text-sm font-medium">{t(`${k}.options`)}</legend><div className="grid gap-2 sm:grid-cols-3">{options.map((o) => <label key={o.id} className="flex items-center gap-2.5 text-sm"><input type="checkbox" name="option" value={o.key} defaultChecked={p?.option_keys.includes(o.key)} className="h-4 w-4" />{o.name[locale === "fr" ? "fr" : "en"]}</label>)}</div></fieldset>
        <SubmitButton>{t("connectAdmin.save")}</SubmitButton>
      </ActionForm>
    </>
  );
}
