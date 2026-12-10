import { errKey } from "@/i18n/errors";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { getCabinSession } from "@/server/cabin";
import { defaultCabinState } from "@/server/adapters/iot";
import { Alert, Container } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { CabinPanel } from "./panel";
import { endSessionAction, extendAction } from "../actions";

export default async function CabinPage({ params, searchParams }: { params: Promise<{ itemId: string }>; searchParams: Promise<{ error?: string }> }) {
  const { itemId } = await params;
  const { error } = await searchParams;
  const { t } = await getI18n();
  const user = await requireUser(`/cabin/${itemId}`);
  const s = await getCabinSession(user.id, itemId);
  if (!s) notFound();
  const live = s.status === "active" && ["confirmed", "checked_in"].includes(s.booking_status) && Date.now() < s.ends_at.getTime() && Date.now() > s.starts_at.getTime() - 10 * 60_000;
  const L = (k: string) => t(`access.cabin.${k}`);
  return (
    <Container className="max-w-3xl py-10">
      <Link href={`/account/bookings/${s.booking_id}`} className="text-sm underline">← {t("common.actions.back")}</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-display text-3xl">{L("title")}</h1><p className="text-sm text-muted">{s.resource_name} · {s.location_name}</p></div>
        <SimulationBadge label={t("common.simulation.iot")} />
      </div>
      {error && <div className="mt-4"><Alert tone="danger">{t(errKey(error))}</Alert></div>}
      {!live ? <div className="mt-6"><Alert tone="warning">{L("notActive")}</Alert></div> : (
        <div className="mt-6 space-y-6">
          <CabinPanel itemId={itemId} initial={{ ...defaultCabinState, ...s.device_state }} endsAt={s.ends_at.toISOString()} sounds={s.sound_profiles} timeZone={s.timezone}
            labels={{ remaining: L("remaining"), light: L("light"), colorTemp: L("colorTemp"), warm: L("warm"), neutral: L("neutral"), cool: L("cool"), temperature: L("temperature"), ventilation: L("ventilation"), sound: L("sound"), volume: L("volume"), alarm: L("alarm"), alarmAt: L("alarmAt"), dnd: L("dnd"), applied: L("applied"), error: t("common.errors.generic"), assistance: L("assistance"), assistanceSent: L("assistanceSent"), sos: L("sos"), sosConfirm: L("sosConfirm"), sosSent: L("sosSent"),
              sounds: { silence: t("access.cabin.sounds.silence"), rain: t("access.cabin.sounds.rain"), ocean: t("access.cabin.sounds.ocean"), forest: t("access.cabin.sounds.forest") } }} />
          <div className="flex flex-wrap gap-3 rounded-[1.25rem] border border-border p-4">
            <form action={extendAction} className="flex items-center gap-2">
              <input type="hidden" name="itemId" value={itemId} />
              <span className="text-sm font-medium">{L("extend")}</span>
              <Button type="submit" name="minutes" value="30" variant="secondary" size="sm">+30 min</Button>
              <Button type="submit" name="minutes" value="60" variant="secondary" size="sm">+60 min</Button>
            </form>
            <form action={endSessionAction} className="ml-auto"><input type="hidden" name="itemId" value={itemId} /><Button type="submit" variant="ghost" size="sm">{L("end")}</Button></form>
          </div>
          <Alert>{L("safety")} {t("access.egress")}</Alert>
        </div>
      )}
    </Container>
  );
}
