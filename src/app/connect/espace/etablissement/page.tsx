import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Field, Input, Select } from "@/components/ui/primitives";
import { COUNTRIES, DELIVERY_TYPES, SEGMENTS, type Address } from "@/lib/connect";
import { requireBuyer } from "@/server/connect/session";
import { getCustomer } from "@/server/connect/space";
import { establishmentAction } from "../actions";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.establishment.title") }; }
export default async function EstablishmentPage() {
  const { t } = await getI18n();
  const { user, current } = await requireBuyer();
  const c = (await getCustomer(user.id, current.customer_id))!;
  const f = (name: string, label: string, value: string | null | undefined, max = 160) => <Field label={label} htmlFor={name}><Input id={name} name={name} defaultValue={value ?? ""} maxLength={max} /></Field>;
  const addr = (p: "b" | "d", a: Partial<Address>) => <div className="grid gap-4 sm:grid-cols-2">{f(`${p}Line1`, t("connect.form.line1"), a.line1, 200)}{f(`${p}Line2`, t("connect.form.line2"), a.line2, 200)}{f(`${p}Postal`, t("connect.form.postalCode"), a.postalCode, 12)}{f(`${p}City`, t("connect.form.city"), a.city, 120)}<Field label={t("connect.form.country")} htmlFor={`${p}Country`}><Select id={`${p}Country`} name={`${p}Country`} defaultValue={a.country ?? "FR"}>{COUNTRIES.map((x) => <option key={x} value={x}>{t(`connect.countries.${x}`)}</option>)}</Select></Field></div>;
  // key: after saving, the form shows the stored values again
  return (
    <>
      <h1 className="font-display text-4xl">{t("connect.space.establishment.title")}</h1>
      <ActionForm key={JSON.stringify(c)} action={establishmentAction} className="mt-8 space-y-10">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t("connect.space.establishment.name")} *`} htmlFor="name"><Input id="name" name="name" required minLength={2} maxLength={160} defaultValue={c.name} /></Field>
          <Field label={t("connect.form.segment")} htmlFor="segment"><Select id="segment" name="segment" defaultValue={c.segment}>{SEGMENTS.map((s) => <option key={s} value={s}>{t(`connect.form.segments.${s}`)}</option>)}</Select></Field>
          {f("phone", t("connect.form.phone"), c.phone, 30)}{f("vatNumber", t("connect.form.vat"), c.vat_number, 20)}
        </div>
        <fieldset><legend className="mb-4 font-display text-2xl">{t("connect.form.billing")}</legend>{addr("b", c.billing)}</fieldset>
        <fieldset className="space-y-4"><legend className="mb-4 font-display text-2xl">{t("connect.form.delivery")}</legend>
          <Field label={t("connect.form.deliveryType")} htmlFor="type"><Select id="type" name="type" defaultValue={c.delivery.type ?? "premises"}>{DELIVERY_TYPES.map((d) => <option key={d} value={d}>{t(`connect.form.deliveryTypes.${d}`)}</option>)}</Select></Field>{addr("d", c.delivery)}</fieldset>
        <fieldset><legend className="mb-4 font-display text-2xl">{t("connect.form.access")}</legend><div className="grid gap-4 sm:grid-cols-2">{f("floor", t("connect.form.floor"), c.delivery.floor, 60)}
          <Field label={t("connect.form.elevator")} htmlFor="elevator"><Select id="elevator" name="elevator" defaultValue={c.delivery.elevator ?? "unknown"}>{(["unknown", "yes", "no"] as const).map((v) => <option key={v} value={v}>{t(`connect.form.elevators.${v}`)}</option>)}</Select></Field>
          {f("access", t("connect.form.building"), c.delivery.access, 300)}{f("parking", t("connect.form.parking"), c.delivery.parking, 300)}{f("receptionContact", t("connect.form.reception"), c.delivery.receptionContact)}{f("slots", t("connect.form.slots"), c.delivery.slots, 300)}</div></fieldset>
        <SubmitButton>{t("common.actions.save")}</SubmitButton>
      </ActionForm>
    </>
  );
}
