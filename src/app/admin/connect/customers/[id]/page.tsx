import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, Select } from "@/components/ui/primitives";
import { requireUser } from "@/server/auth";
import { adminProducts, adminUnitProducts } from "@/server/connect/admin";
import { getCustomer, listUnits, team, type Unit } from "@/server/connect/space";
import { AddressDetails } from "../../address";
import { unitAction } from "../../actions";

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { t } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.customers";
  const c = await getCustomer(u.id, id);
  if (!c) notFound();
  const [units, products, links, people] = await Promise.all([listUnits(u.id, id), adminProducts(u.id), adminUnitProducts(u.id, id), team(u.id, id)]);
  const form = (x: Unit | null) => {
    const i = (n: string) => `${n}-${x?.id ?? "new"}`;
    const f = (n: string, label: string, v?: string | null, extra: object = {}) => <Field label={label} htmlFor={i(n)}><Input id={i(n)} name={n} defaultValue={v ?? ""} maxLength={120} {...extra} /></Field>;
    return (
      <ActionForm key={x ? JSON.stringify(x) : `new-${units.length}`} action={unitAction} className="space-y-4"><input type="hidden" name="customerId" value={id} />{x && <input type="hidden" name="id" value={x.id} />}
        <div className="grid gap-4 sm:grid-cols-2">{f("label", t(`${k}.label`), x?.label, { required: true, maxLength: 80 })}
          <Field label={t(`${k}.product`)} htmlFor={i("productId")}><Select id={i("productId")} name="productId" defaultValue={links.find((l) => l.id === x?.id)?.product_id}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
          {f("serial", t(`${k}.serial`), x?.serial_number, { maxLength: 80 })}{f("installedOn", t(`${k}.installed`), x?.installed_on, { type: "date" })}{f("site", t(`${k}.site`), x?.site)}{f("room", t(`${k}.room`), x?.room)}
          <Field label={t("connectAdmin.orders.status")} htmlFor={i("status")}><Select id={i("status")} name="status" defaultValue={x?.status ?? "in_service"}>{(["in_service", "cleaning", "maintenance", "retired"] as const).map((s) => <option key={s} value={s}>{t(`connect.space.cocoons.status.${s}`)}</option>)}</Select></Field></div>
        <SubmitButton variant={x ? "secondary" : "primary"}>{t(x ? "connectAdmin.save" : `${k}.addUnit`)}</SubmitButton></ActionForm>
    );
  };
  return (
    <>
      <h1 className="font-display text-3xl">{c.name} {c.is_demo && <Badge tone="warning">{t("connectAdmin.demo")}</Badge>}</h1><p className="text-muted">{t(`connect.form.segments.${c.segment}`)}</p>
      <div className="mt-6 grid gap-6 text-sm lg:grid-cols-3">
        <Card className="p-5"><h2 className="mb-2 font-semibold">{t(`${k}.team`)}</h2><ul className="space-y-2">{people.map((p) => <li key={p.user_id}>{p.display_name} <span className="text-muted">({t(`connect.space.users.roles.${p.role}`)})</span><span className="block break-all text-muted">{p.email}</span></li>)}</ul></Card>
        <Card className="p-5"><h2 className="mb-2 font-semibold">{t("connect.form.billing")}</h2><AddressDetails a={c.billing} t={t} /></Card><Card className="p-5"><h2 className="mb-2 font-semibold">{t("connect.form.delivery")}</h2><AddressDetails a={c.delivery} t={t} /></Card>
      </div>
      <h2 className="mt-8 font-display text-2xl">{t(`${k}.units`)}</h2>
      <div className="mt-4 space-y-3">{units.map((x) => <Card key={x.id} className="p-5"><details><summary className="cursor-pointer font-medium">{x.label} <span className="font-normal text-muted">— {x.product_name} · {t(`connect.space.cocoons.status.${x.status}`)}</span></summary><div className="mt-5">{form(x)}</div></details></Card>)}</div>
      <Card className="mt-6 p-5"><h3 className="mb-4 font-display text-xl">{t(`${k}.addUnit`)}</h3>{form(null)}</Card>
    </>
  );
}
