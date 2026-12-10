import { getI18n } from "@/i18n/server";
import { requirePerm } from "@/server/auth";
import { coachLocations, coachServices, coachSessions, myCoach } from "@/server/health";
import { Alert, Badge, Card, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime, formatTime, tr } from "@/lib/utils";
import { localDateStr } from "@/lib/time";
import { createSessionAction } from "../actions";

export default async function CoachPage() {
  const u = await requirePerm("coach.portal");
  const { t, locale } = await getI18n();
  const c = await myCoach(u.id);
  if (!c) return <><PageHeader title={t("pro.coach.title")} /><EmptyState title={t("pro.noProfile")} /></>;
  const now = new Date();
  const [sessions, locs, services] = await Promise.all([coachSessions(u.id, now, new Date(now.getTime() + 14 * 86_400_000)), coachLocations(u.id), coachServices(c.field)]);
  return (
    <>
      <PageHeader eyebrow={t("pro.coach.title")} title={c.display_name} description={c.specialties.join(" · ")}>
        <Badge tone={c.verification_status === "verified" ? "success" : "warning"}>{t(`pro.status.${c.verification_status}`)}</Badge>
      </PageHeader>
      {c.is_demo && <div className="mb-4"><Alert>{t("pro.demo")}</Alert></div>}
      <h2 className="mb-1 font-display text-2xl">{t("pro.coach.sessions")}</h2>
      <p className="mb-3 text-xs text-muted">{t("pro.coach.privacy")}</p>
      {sessions.length ? (
        <Card><ul className="divide-y divide-border">{sessions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <div className="min-w-0 flex-1"><p className="font-medium">{tr(s.title, locale)}</p><p className="text-muted">{formatDateTime(s.starts_at, locale, s.timezone, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} → {formatTime(s.ends_at, locale, s.timezone)} · {s.location_name}</p></div>
            <div className="w-40"><div className="h-2 rounded-full bg-surface-2" role="progressbar" aria-valuenow={s.booked} aria-valuemin={0} aria-valuemax={s.capacity} aria-label={t("pro.coach.booked", { booked: s.booked, capacity: s.capacity })}><div className="h-2 rounded-full bg-accent" style={{ width: `${Math.min(100, (s.booked / s.capacity) * 100)}%` }} /></div><p className="mt-1 text-xs text-muted">{t("pro.coach.booked", { booked: s.booked, capacity: s.capacity })}</p></div>
            <Badge>{t(`pro.coach.status.${s.status}`)}</Badge>
          </li>
        ))}</ul></Card>
      ) : <EmptyState title={t("pro.coach.empty")} />}

      <Card className="mt-8 p-5">
        <h2 className="font-display text-xl">{t("pro.coach.create")}</h2>
        {c.verification_status !== "verified" ? <p className="mt-2 text-sm text-muted">{t("pro.coach.notVerified")}</p>
          : !locs.length ? <p className="mt-2 text-sm text-muted">{t("pro.coach.noLocations")}</p> : (
            <ActionForm action={createSessionAction} className="mt-4 grid gap-3 sm:grid-cols-3">
              <Field label={t("pro.coach.location")} htmlFor="locationId"><Select id="locationId" name="locationId">{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Select></Field>
              <Field label={t("pro.coach.service")} htmlFor="serviceId"><Select id="serviceId" name="serviceId">{services.map((s) => <option key={s.id} value={s.id}>{tr(s.name, locale)}</option>)}</Select></Field>
              <Field label={t("pro.coach.sessionTitle")} htmlFor="title"><Input id="title" name="title" maxLength={80} required /></Field>
              <Field label={t("pro.coach.date")} htmlFor="date"><Input id="date" name="date" type="date" min={localDateStr(now, locs[0]!.timezone)} required /></Field>
              <Field label={t("pro.coach.time")} htmlFor="time"><Input id="time" name="time" type="time" step={900} required /></Field>
              <Field label={t("pro.coach.duration")} htmlFor="durationMin"><Select id="durationMin" name="durationMin" defaultValue="60">{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m}</option>)}</Select></Field>
              <Field label={t("pro.coach.capacity")} htmlFor="capacity"><Input id="capacity" name="capacity" type="number" min={1} max={40} defaultValue={12} required /></Field>
              <div className="flex items-end sm:col-span-2"><SubmitButton>{t("common.actions.create")}</SubmitButton></div>
            </ActionForm>
          )}
      </Card>
    </>
  );
}
