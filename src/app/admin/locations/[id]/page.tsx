import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { hasPerm } from "@/server/auth";
import { sql } from "@/server/db";
import { Alert, Badge, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { tr } from "@/lib/utils";
import { guard } from "../../guard";
import { createResourceAction, resourceStatusAction, toggleServiceAction, updateLocationAction } from "../../actions";
import { StatusFields } from "../location-fields";

export default async function EditLocation({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { user } = await guard(["catalog.manage"], `/admin/locations/${id}`);
  if (!(await hasPerm(user.id, "catalog.manage", id))) notFound();
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const [loc] = await sql<{ id: string; name: string; status: string; is_demo: boolean; address: string; support_phone: string | null; description: Record<string, string>; opening_hours: unknown }[]>`
    select id, name, status, is_demo, address, support_phone, description, opening_hours from locations where id = ${id}`;
  if (!loc) notFound();
  const [services, resources] = await Promise.all([
    sql<{ id: string; key: string; name: Record<string, string>; active: boolean | null }[]>`select s.id, s.key, s.name, ls.active from services s left join location_services ls on ls.service_id = s.id and ls.location_id = ${id} where s.active order by s.sort_order`,
    sql<{ id: string; code: string; name: string; category: string; status: string; accessible: boolean; service_key: string }[]>`select r.id, r.code, r.name, r.category, r.status, r.accessible, s.key as service_key from resources r join services s on s.id = r.service_id where r.location_id = ${id} order by r.code`,
  ]);
  const back = `/admin/locations/${id}`;
  return (
    <>
      <PageHeader eyebrow={t("admin.locations.title")} title={loc.name}><Badge tone={loc.is_demo ? "sand" : "sage"}>{t(`common.locationStatus.${loc.status}`)}</Badge></PageHeader>
      {sp.created && <div className="mb-4"><Alert tone="success">{t("admin.locations.created")}</Alert></div>}
      <Card className="p-6">
        <h2 className="mb-4 font-display text-xl">{t("admin.locations.edit")}</h2>
        <ActionForm action={updateLocationAction} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={loc.id} />
          <Field label={t("admin.locations.name")} htmlFor="name"><Input id="name" name="name" defaultValue={loc.name} required maxLength={120} /></Field>
          <Field label={t("admin.locations.address")} htmlFor="address"><Input id="address" name="address" defaultValue={loc.address} required maxLength={200} /></Field>
          <StatusFields t={t} status={loc.status} isDemo={loc.is_demo} />
          <Field label={t("admin.locations.phone")} htmlFor="phone"><Input id="phone" name="phone" defaultValue={loc.support_phone ?? ""} maxLength={30} /></Field>
          <div />
          <Field label={t("admin.locations.descFr")} htmlFor="descFr"><Textarea id="descFr" name="descFr" rows={3} defaultValue={loc.description.fr ?? ""} maxLength={2000} /></Field>
          <Field label={t("admin.locations.descEn")} htmlFor="descEn"><Textarea id="descEn" name="descEn" rows={3} defaultValue={loc.description.en ?? ""} maxLength={2000} /></Field>
          <div className="md:col-span-2"><Field label={t("admin.locations.hours")} htmlFor="hours" hint={t("admin.locations.hoursHint")}><Textarea id="hours" name="hours" rows={4} className="font-mono text-xs" defaultValue={JSON.stringify(loc.opening_hours)} /></Field></div>
          <div className="md:col-span-2"><SubmitButton>{t("common.actions.save")}</SubmitButton></div>
        </ActionForm>
      </Card>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("admin.locations.services")}</h2>
      <div className="flex flex-wrap gap-2">
        {services.map((s) => (
          <form key={s.id} action={toggleServiceAction}>
            <input type="hidden" name="locationId" value={id} /><input type="hidden" name="serviceId" value={s.id} /><input type="hidden" name="active" value={s.active ? "0" : "1"} />
            <button type="submit" aria-pressed={!!s.active} className={`rounded-full border px-3 py-1.5 text-sm ${s.active ? "border-accent bg-accent-soft" : "border-border text-muted"}`}>{tr(s.name, locale)}</button>
          </form>
        ))}
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("admin.locations.resources")}</h2>
      <Card className="divide-y divide-border">
        {resources.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="w-16 font-mono">{r.code}</span>
            <span className="min-w-0 flex-1">{r.name} <span className="text-muted">· {r.service_key} · {r.category}{r.accessible ? " · PMR" : ""}</span></span>
            <form action={resourceStatusAction} className="flex items-center gap-2">
              <input type="hidden" name="resourceId" value={r.id} /><input type="hidden" name="back" value={back} />
              <Select name="status" defaultValue={["available", "cleaning", "maintenance", "out_of_service"].includes(r.status) ? r.status : "available"} aria-label={t("admin.locations.setStatus")} className="h-9 w-40">
                {["available", "cleaning", "maintenance", "out_of_service"].map((s) => <option key={s} value={s}>{t(`admin.locations.resourceStatus.${s}`)}</option>)}
              </Select>
              <SubmitButton variant="secondary">{t("common.actions.save")}</SubmitButton>
            </form>
            <Badge tone={r.status === "available" ? "success" : r.status === "emergency" ? "danger" : "warning"}>{t(`admin.locations.resourceStatus.${r.status}`)}</Badge>
          </div>
        ))}
      </Card>
      <Card className="mt-4 p-5">
        <h3 className="font-medium">{t("admin.locations.addResource")}</h3>
        <ActionForm action={createResourceAction} className="mt-3 grid gap-3 md:grid-cols-3">
          <input type="hidden" name="locationId" value={id} />
          <Field label={t("admin.catalog.service")} htmlFor="serviceId"><Select id="serviceId" name="serviceId">{services.map((s) => <option key={s.id} value={s.id}>{tr(s.name, locale)}</option>)}</Select></Field>
          <Field label={t("admin.locations.code")} htmlFor="code"><Input id="code" name="code" required maxLength={20} pattern="[A-Za-z0-9-]{1,20}" /></Field>
          <Field label={t("admin.locations.name")} htmlFor="rname"><Input id="rname" name="name" required maxLength={80} /></Field>
          <Field label={t("admin.locations.category")} htmlFor="category"><Input id="category" name="category" defaultValue="standard" maxLength={30} /></Field>
          <Field label={t("admin.locations.capacity")} htmlFor="capacity"><Input id="capacity" name="capacity" type="number" min={1} max={200} defaultValue={1} /></Field>
          <Field label={t("admin.locations.buffer")} htmlFor="buffer"><Input id="buffer" name="buffer" type="number" min={0} max={240} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="accessible" className="h-4 w-4" />{t("admin.locations.accessible")}</label>
          <div className="md:col-span-3"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
        </ActionForm>
      </Card>
    </>
  );
}
