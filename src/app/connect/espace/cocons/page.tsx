import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Badge, Card, EmptyState, Input } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn, formatDateTime, formatTime } from "@/lib/utils";
import { localDateStr, shiftDateStr } from "@/lib/time";
import { getSpace } from "@/server/connect/session";
import { BOOKING_DAYS, dayAvailability, listUnits, usage } from "@/server/connect/space";
import { redirect } from "next/navigation";
import { cancelReservationAction, cleaningAction, reserveAction } from "../actions";

export async function generateMetadata(): Promise<Metadata> { return { title: (await getI18n()).t("connect.space.cocoons.title") }; }
export default async function CocoonsPage({ searchParams }: { searchParams: Promise<{ jour?: string }> }) {
  const { t, locale } = await getI18n();
  const { user, current, buyer } = await getSpace();
  if (!current) redirect("/connect/espace");
  const units = await listUnits(user.id, current.customer_id);
  const today = localDateStr(new Date(), units[0]?.timezone ?? "Europe/Paris"), last = shiftDateStr(today, BOOKING_DAYS);
  const q = (await searchParams).jour;
  const day = q && /^\d{4}-\d{2}-\d{2}$/.test(q) && q >= today && q <= last ? q : today;
  const [slots, stats] = await Promise.all([dayAvailability(user.id, current.customer_id, units, day), buyer ? usage(user.id, current.customer_id) : []]);
  const max = Math.max(1, ...stats.map((s) => s.reservations));
  const k = "connect.space.cocoons";
  return (
    <>
      <h1 className="font-display text-4xl">{t(`${k}.title`)}</h1>
      {!units.length ? <div className="mt-8"><EmptyState title={t(`${k}.empty`)} description={t(`${k}.emptyText`)} /></div> : <>
        <form className="mt-8 flex items-end gap-2"><label className="text-sm font-medium"><span className="mb-1.5 block">{t(`${k}.day`)}</span><Input type="date" name="jour" defaultValue={day} min={today} max={last} /></label><Button type="submit" variant="secondary">{t(`${k}.show`)}</Button></form>
        <p className="mt-3 text-sm text-muted">{t(`${k}.legend`)}</p>
        <div className="mt-6 space-y-5">{units.map((u) => (
          <Card key={u.id} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-2xl">{u.label}</h2><p className="text-sm text-muted">{[u.product_name, u.site, u.room].filter(Boolean).join(" · ")}</p><p className="text-sm text-muted">{u.last_cleaned_at ? t(`${k}.lastCleaned`, { date: formatDateTime(u.last_cleaned_at, locale, u.timezone) }) : t(`${k}.neverCleaned`)}</p></div><Badge tone={u.status === "in_service" ? "success" : "warning"}>{t(`${k}.status.${u.status}`)}</Badge></div>
            {u.status !== "in_service" ? <p className="mt-4 text-sm">{t(`${k}.unavailable`)}</p> : (
              <ul aria-label={t(`${k}.slots`, { name: u.label })} className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6 xl:grid-cols-8">{slots.get(u.id)!.map((s) => {
                const time = formatTime(s.startsAt, locale, u.timezone), box = "flex h-12 w-full flex-col items-center justify-center rounded-xl border text-sm leading-tight";
                if (s.state === "free" || (s.state === "mine" && s.startsAt.getTime() > Date.now())) {
                  const mine = s.state === "mine";
                  return <li key={time}><ActionForm action={mine ? cancelReservationAction : reserveAction}><input type="hidden" name={mine ? "reservationId" : "unitId"} value={mine ? s.reservationId : u.id} /><input type="hidden" name="startsAt" value={s.startsAt.toISOString()} />
                    <button type="submit" aria-label={t(mine ? `${k}.cancelSlot` : `${k}.book`, { time })} className={cn(box, "cursor-pointer", mine ? "border-accent bg-accent text-white dark:text-ink" : "border-accent/50 hover:bg-accent-soft")}><span className="font-medium">{time}</span><span className="text-xs">{t(mine ? `${k}.mine` : `${k}.free`)}</span></button></ActionForm></li>;
                }
                return <li key={time} className={cn(box, "border-transparent bg-surface-2 text-muted")}><span>{time}</span><span className="text-xs">{t(`${k}.${s.state}`)}</span></li>;
              })}</ul>)}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
              {buyer && u.status !== "maintenance" && <>{u.status === "in_service" && <ActionForm action={cleaningAction}><input type="hidden" name="unitId" value={u.id} /><input type="hidden" name="op" value="start" /><SubmitButton variant="secondary" className="h-9">{t(`${k}.startCleaning`)}</SubmitButton></ActionForm>}<ActionForm action={cleaningAction}><input type="hidden" name="unitId" value={u.id} /><input type="hidden" name="op" value="done" /><SubmitButton variant="secondary" className="h-9">{t(`${k}.markCleaned`)}</SubmitButton></ActionForm></>}
              <Link href={`/connect/espace/maintenance?cocon=${u.id}`} className={buttonVariants({ variant: "ghost", size: "sm" })}>{t(`${k}.report`)}</Link>
            </div>
          </Card>))}</div>
        {buyer && <section className="mt-12 max-w-xl"><h2 className="font-display text-2xl">{t(`${k}.usageTitle`)}</h2>
          {stats.length ? <dl className="mt-5 space-y-3">{stats.map((s) => <div key={s.bucket} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm"><dt>{t(`${k}.buckets.${s.bucket}`)}</dt><div aria-hidden className="h-3 rounded-r bg-accent" style={{ width: `${(s.reservations / max) * 100}%` }} /><dd className="tabular-nums">{t(`${k}.usageCount`, { n: s.reservations })}</dd></div>)}</dl> : <p className="mt-3">{t(`${k}.usageNone`)}</p>}
          <p className="mt-3 text-sm text-muted">{t(`${k}.usageNote`)}</p></section>}
      </>}
      <section className="mt-12 rounded-[1.25rem] border border-dashed border-border p-6"><h2 className="font-semibold">{t(`${k}.soonTitle`)}</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">{([1, 2, 3, 4] as const).map((n) => <li key={n}>{t(`connect.platform.d${n}`)}</li>)}</ul></section>
    </>
  );
}
