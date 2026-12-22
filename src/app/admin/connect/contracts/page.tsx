import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import { requireUser } from "@/server/auth";
import { adminContracts } from "@/server/connect/admin";
import { contractAction } from "../actions";

export default async function AdminContracts() {
  const { t, locale } = await getI18n();
  const u = await requireUser(), k = "connectAdmin.contracts";
  const rows = await adminContracts(u.id);
  return (
    <>
      <h1 className="font-display text-3xl">{t(`${k}.title`)}</h1>
      <div className="mt-6 space-y-4">{rows.length ? rows.map((c) => (
        <Card key={c.id} className="p-5"><h2 className="font-semibold">{c.reference} — {c.customer_name} {c.is_demo && <Badge tone="warning">{t("connectAdmin.demo")}</Badge>}</h2><p className="mb-4 text-sm text-muted">{formatMoney(c.monthly_cents, c.currency, locale)} {t("connect.space.contracts.monthly")}{c.order_reference && ` · ${c.order_reference}`}</p>
          <ActionForm key={JSON.stringify(c)} action={contractAction} className="space-y-4"><input type="hidden" name="id" value={c.id} /><div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("connectAdmin.orders.status")} htmlFor={`s-${c.id}`}><Select id={`s-${c.id}`} name="status" defaultValue={c.status}>{(["draft", "active", "ended", "terminated"] as const).map((s) => <option key={s} value={s}>{t(`connect.space.contracts.status.${s}`)}</option>)}</Select></Field>
            <Field label={t(`${k}.start`)} htmlFor={`a-${c.id}`}><Input id={`a-${c.id}`} name="startsOn" type="date" defaultValue={c.starts_on ?? ""} /></Field><Field label={t(`${k}.end`)} htmlFor={`b-${c.id}`}><Input id={`b-${c.id}`} name="endsOn" type="date" defaultValue={c.ends_on ?? ""} /></Field></div>
            <Field label={t(`${k}.terms`)} htmlFor={`t-${c.id}`}><Textarea id={`t-${c.id}`} name="terms" maxLength={4000} defaultValue={c.terms ?? ""} /></Field><SubmitButton variant="secondary">{t("connectAdmin.save")}</SubmitButton></ActionForm></Card>)) : <p className="text-muted">{t(`${k}.empty`)}</p>}</div>
    </>
  );
}
