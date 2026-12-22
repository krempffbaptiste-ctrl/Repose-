import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, Field, Select, Textarea } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import { getSpace } from "@/server/connect/session";
import { listService, listUnits } from "@/server/connect/space";
import { serviceAction } from "../actions";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.maintenance.title") }; }
export default async function MaintenancePage({ searchParams }: { searchParams: Promise<{ cocon?: string }> }) {
  const { t, locale } = await getI18n();
  const { user, current } = await getSpace();
  if (!current) redirect("/connect/espace");
  const [{ cocon }, rows, units] = await Promise.all([searchParams, listService(user.id, current.customer_id), listUnits(user.id, current.customer_id)]);
  const k = "connect.space.maintenance";
  return (
    <>
      <h1 className="font-display text-4xl">{t(`${k}.title`)}</h1>
      <Card className="mt-8 p-6"><h2 className="font-display text-2xl">{t(`${k}.new`)}</h2><p className="mb-5 mt-1 text-sm text-muted">{t(`${k}.safetyNote`)}</p>
        <ActionForm action={serviceAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t(`${k}.unit`)} htmlFor="unitId"><Select id="unitId" name="unitId" defaultValue={units.find((u) => u.id === cocon)?.id ?? ""}><option value="">{t(`${k}.noUnit`)}</option>{units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}</Select></Field>
            <Field label={t(`${k}.category`)} htmlFor="category"><Select id="category" name="category">{(["breakdown", "wear", "cleaning", "safety", "question"] as const).map((c) => <option key={c} value={c}>{t(`${k}.categories.${c}`)}</option>)}</Select></Field>
          </div>
          <Field label={t(`${k}.description`)} htmlFor="description" hint={t(`${k}.descriptionHint`)}><Textarea id="description" name="description" required minLength={5} maxLength={2000} /></Field>
          <SubmitButton>{t(`${k}.submit`)}</SubmitButton>
        </ActionForm></Card>
      {rows.length ? <ul className="mt-10 divide-y divide-border border-y border-border">{rows.map((s) => <li key={s.id} className="py-5"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-medium">{s.reference} — {t(`${k}.categories.${s.category}`)}{s.unit_label && ` · ${s.unit_label}`}</h2><Badge tone={["resolved", "closed"].includes(s.status) ? "success" : "sage"}>{t(`${k}.status.${s.status}`)}</Badge></div><p className="mt-1 whitespace-pre-line text-sm">{s.description}</p><p className="mt-1 text-sm text-muted">{formatDateTime(s.created_at, locale)}{s.scheduled_for && ` · ${t(`${k}.scheduled`, { date: formatDateTime(`${s.scheduled_for}T12:00:00Z`, locale, undefined, { dateStyle: "medium" }) })}`}</p>{s.reply && <p className="mt-2 border-l-2 border-sky pl-3 text-sm">{s.reply}</p>}</li>)}</ul> : <p className="mt-8 text-muted">{t(`${k}.empty`)}</p>}
    </>
  );
}
