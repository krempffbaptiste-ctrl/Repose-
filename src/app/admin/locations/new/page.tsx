import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";
import { Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { guard } from "../../guard";
import { createLocationAction } from "../../actions";
import { StatusFields } from "../location-fields";

const KINDS = ["airport", "train_station", "campus", "mall", "hotel", "highway_rest_area", "city_center", "corporate_site", "parking"];

export default async function NewLocation() {
  await guard(["locations.create"], "/admin/locations/new");
  const { t } = await getI18n();
  const orgs = await sql<{ id: string; name: string }[]>`select id, name from organizations where kind in ('ripose_hq','franchise','independent','partner') and status <> 'closed' order by kind, name`;
  const F = ({ k, name, ...p }: { k: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) => <Field label={t(`admin.locations.${k}`)} htmlFor={name}><Input id={name} name={name} {...p} /></Field>;
  return (
    <>
      <PageHeader title={t("admin.locations.create")} />
      <Card className="p-6">
        <ActionForm action={createLocationAction} className="grid gap-4 md:grid-cols-2">
          <F k="name" name="name" required maxLength={120} />
          <F k="slug" name="slug" required pattern="[a-z0-9-]{3,60}" placeholder="paris-gare-de-lyon" />
          <Field label={t("admin.locations.kind")} htmlFor="kind"><Select id="kind" name="kind">{KINDS.map((k) => <option key={k} value={k}>{t(`admin.locations.kinds.${k}`)}</option>)}</Select></Field>
          <Field label={t("admin.locations.tier")} htmlFor="tier"><Select id="tier" name="tier" defaultValue="signature">{(["signature", "essentiel"] as const).map((k) => <option key={k} value={k}>{t(`admin.locations.tiers.${k}`)}</option>)}</Select></Field>
          <Field label={t("admin.locations.organization")} htmlFor="organizationId"><Select id="organizationId" name="organizationId">{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select></Field>
          <StatusFields t={t} />
          <F k="country" name="countryCode" required maxLength={2} defaultValue="FR" />
          <F k="city" name="city" required maxLength={80} />
          <F k="address" name="address" required maxLength={200} />
          <F k="postal" name="postalCode" maxLength={20} />
          <F k="lat" name="lat" type="number" step="any" required />
          <F k="lng" name="lng" type="number" step="any" required />
          <F k="timezone" name="timezone" required defaultValue="Europe/Paris" />
          <F k="currency" name="currency" required maxLength={3} defaultValue="EUR" />
          <F k="vat" name="vatRate" type="number" step="0.0001" min={0} max={0.5} required defaultValue="0.20" />
          <F k="phone" name="phone" type="tel" maxLength={30} />
          <Field label={t("admin.locations.descFr")} htmlFor="descFr"><Textarea id="descFr" name="descFr" rows={3} maxLength={2000} /></Field>
          <Field label={t("admin.locations.descEn")} htmlFor="descEn"><Textarea id="descEn" name="descEn" rows={3} maxLength={2000} /></Field>
          <div className="md:col-span-2"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
