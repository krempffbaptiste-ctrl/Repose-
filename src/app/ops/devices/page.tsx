import { getI18n } from "@/i18n/server";
import { withUser } from "@/server/db";
import { recentAccessEvents } from "@/server/ops";
import { Badge, Card, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime } from "@/lib/utils";
import { LocationPicker, opsContext } from "../shared";
import { simulateScanAction } from "../actions";

export default async function DevicesPage({ searchParams }: { searchParams: Promise<{ loc?: string }> }) {
  const { user, locations, current } = await opsContext(["access.manage"], "/ops/devices", (await searchParams).loc);
  const { t, locale } = await getI18n();
  const [devices, events] = await Promise.all([
    withUser(user.id, (tx) => tx<{ id: string; label: string; kind: string }[]>`select id, label, kind from access_devices where location_id = ${current.id} and adapter = 'simulation' and kind in ('door_lock','locker_lock','turnstile','cabin_controller') order by label`),
    recentAccessEvents(user.id, current.id),
  ]);
  return (
    <>
      <PageHeader eyebrow={current.name} title={t("ops.devices.title")} description={t("ops.devices.intro")} />
      <div className="mb-4"><SimulationBadge label={t("common.simulation.iot")} /></div>
      <LocationPicker t={t} locations={locations} current={current} />
      <Card className="p-5">
        <ActionForm action={simulateScanAction} className="grid gap-3 md:grid-cols-3">
          <Field label={t("ops.devices.device")} htmlFor="deviceId"><Select id="deviceId" name="deviceId">{devices.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</Select></Field>
          <Field label={t("ops.devices.token")} htmlFor="token"><Input id="token" name="token" maxLength={500} autoComplete="off" className="font-mono text-xs" /></Field>
          <Field label={t("ops.devices.pin")} htmlFor="pin"><Input id="pin" name="pin" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" autoComplete="off" /></Field>
          <div className="md:col-span-3"><SubmitButton>{t("ops.devices.scan")}</SubmitButton></div>
        </ActionForm>
      </Card>
      <h2 className="mb-3 mt-8 font-display text-xl">{t("ops.devices.events")}</h2>
      <Card className="divide-y divide-border">{events.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center gap-3 p-3 text-sm"><span className="w-40 text-xs text-muted">{formatDateTime(e.created_at, locale, current.timezone)}</span><span className="flex-1">{e.device ?? "—"} · {e.method}</span>
          <Badge tone={e.result === "granted" ? "success" : "danger"}>{t(`ops.devices.results.${e.result}`)}</Badge></div>))}</Card>
    </>
  );
}
