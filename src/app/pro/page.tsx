import { errKey } from "@/i18n/errors";
import { redirect } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { hasPerm, requireUser } from "@/server/auth";
import { myAvailability, myPractitioner, myVerifications, practitionerAgenda } from "@/server/health";
import { Alert, Badge, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime, formatMoney, formatTime } from "@/lib/utils";
import { withUser } from "@/server/db";
import { cancelAppointmentAction } from "../health/actions";
import { addAvailabilityAction, outcomeAction, practitionerProfileAction, removeAvailabilityAction } from "./actions";

export default async function ProPage({ searchParams }: { searchParams: Promise<{ error?: string; cancelled?: string }> }) {
  const u = await requireUser("/pro");
  if (!(await hasPerm(u.id, "practitioner.portal"))) {
    if (await hasPerm(u.id, "coach.portal")) redirect("/pro/coach");
    redirect("/forbidden");
  }
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const p = await myPractitioner(u.id);
  if (!p) return <><PageHeader title={t("pro.title")} /><EmptyState title={t("pro.noProfile")} /></>;
  const now = new Date();
  const [upcomingAll, past, avail, verifs, bioRow] = await Promise.all([
    practitionerAgenda(u.id, now, new Date(now.getTime() + 14 * 86_400_000)),
    practitionerAgenda(u.id, new Date(now.getTime() - 14 * 86_400_000), now),
    myAvailability(u.id), myVerifications(u.id),
    withUser(u.id, (tx) => tx<{ bio: Record<string, string> }[]>`select bio from practitioners where id = ${p.id}`),
  ]);
  const bio = bioRow[0]?.bio ?? {};
  const upcoming = upcomingAll.filter((a) => a.status !== "cancelled");
  const statusTone = p.verification_status === "verified" ? "success" : p.verification_status === "pending" ? "warning" : "danger";
  const apptRow = (a: (typeof upcoming)[number], isPast: boolean) => (
    <li key={a.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
      <div className="min-w-0 flex-1"><p className="font-medium">{formatDateTime(a.starts_at, locale, a.timezone, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} → {formatTime(a.ends_at, locale, a.timezone)}</p>
        <p className="text-muted">{t("pro.agenda.patient")} : {a.patient} · {a.location_name}</p></div>
      <Badge tone={a.status === "confirmed" ? "success" : "neutral"}>{t(`pro.agenda.status.${a.status}`)}</Badge>
      {isPast && a.status === "confirmed" && <>
        <form action={outcomeAction}><input type="hidden" name="appointmentId" value={a.id} /><input type="hidden" name="status" value="completed" /><SubmitButton variant="secondary">{t("pro.agenda.done")}</SubmitButton></form>
        <form action={outcomeAction}><input type="hidden" name="appointmentId" value={a.id} /><input type="hidden" name="status" value="no_show" /><SubmitButton variant="secondary">{t("pro.agenda.noShow")}</SubmitButton></form>
      </>}
      {!isPast && a.status === "confirmed" && <form action={cancelAppointmentAction}><input type="hidden" name="appointmentId" value={a.id} /><input type="hidden" name="back" value="/pro" /><SubmitButton variant="secondary">{t("pro.agenda.cancel")}</SubmitButton></form>}
    </li>
  );
  return (
    <>
      <PageHeader eyebrow={t(`health.professions.${p.profession}`)} title={p.display_name} description={t("pro.intro")}>
        <Badge tone={statusTone as never}>{t(`pro.status.${p.verification_status}`)}</Badge>
      </PageHeader>
      <div className="space-y-3">
        {sp.error && <Alert tone="danger">{t(errKey(sp.error))}</Alert>}
        {sp.cancelled && <Alert tone="success">{t("pro.agenda.saved")}</Alert>}
        <Alert tone={p.verification_status === "verified" ? "success" : "warning"}>{t(`pro.statusText.${p.verification_status}`)}{p.is_demo ? ` ${t("pro.demo")}` : ""}</Alert>
        <Alert>{t("pro.agenda.privacy")}</Alert>
      </div>

      <h2 className="mb-3 mt-8 font-display text-2xl">{t("pro.agenda.title")}</h2>
      {upcoming.length ? <Card><ul className="divide-y divide-border">{upcoming.map((a) => apptRow(a, false))}</ul></Card> : <EmptyState title={t("pro.agenda.empty")} />}
      {past.length > 0 && <><h3 className="mb-3 mt-6 font-display text-xl">{t("pro.agenda.past")}</h3><Card><ul className="divide-y divide-border">{past.map((a) => apptRow(a, true))}</ul></Card></>}

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-xl">{t("pro.availability.title")}</h2>
          <p className="mt-1 text-xs text-muted">{t("pro.availability.note")}</p>
          {avail.length ? <ul className="mt-3 divide-y divide-border text-sm">{avail.map((a) => (
            <li key={a.id} className="flex items-center gap-3 py-2"><span className="flex-1">{t(`pro.availability.days.d${a.weekday}`)} · {a.start_time}–{a.end_time} <span className="text-muted">({a.location_name})</span></span>
              <form action={removeAvailabilityAction}><input type="hidden" name="availabilityId" value={a.id} /><SubmitButton variant="secondary">{t("pro.availability.remove")}</SubmitButton></form></li>
          ))}</ul> : <p className="mt-3 text-sm text-muted">{t("pro.availability.empty")}</p>}
          {p.location_id ? (
            <ActionForm action={addAvailabilityAction} className="mt-4 grid grid-cols-3 gap-2">
              <Field label={t("pro.availability.weekday")} htmlFor="weekday"><Select id="weekday" name="weekday">{[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{t(`pro.availability.days.d${d}`)}</option>)}</Select></Field>
              <Field label={t("pro.availability.start")} htmlFor="start"><Input id="start" name="start" type="time" step={900} defaultValue="09:00" required /></Field>
              <Field label={t("pro.availability.end")} htmlFor="end"><Input id="end" name="end" type="time" step={900} defaultValue="12:00" required /></Field>
              <div className="col-span-3"><SubmitButton>{t("pro.availability.add")}</SubmitButton></div>
            </ActionForm>
          ) : <p className="mt-3 text-sm">{t("pro.availability.noLocation")}</p>}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-xl">{t("pro.profile.title")}</h2>
          <p className="mt-1 text-xs text-muted">{t("pro.profile.fee", { amount: formatMoney(p.fee_cents, p.currency, locale) })} {t("pro.profile.noClaims")}</p>
          <ActionForm action={practitionerProfileAction} className="mt-4 space-y-3">
            <Field label={t("pro.profile.bioFr")} htmlFor="bio_fr"><Textarea id="bio_fr" name="bio_fr" rows={3} maxLength={1500} defaultValue={bio.fr ?? ""} /></Field>
            <Field label={t("pro.profile.bioEn")} htmlFor="bio_en"><Textarea id="bio_en" name="bio_en" rows={3} maxLength={1500} defaultValue={bio.en ?? ""} /></Field>
            <Field label={t("pro.profile.languages")} htmlFor="languages"><Input id="languages" name="languages" defaultValue={p.languages.join(", ")} maxLength={40} /></Field>
            <Field label={t("pro.profile.duration")} htmlFor="consultation_min"><Select id="consultation_min" name="consultation_min" defaultValue={String(p.consultation_min)}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}</Select></Field>
            <SubmitButton>{t("common.actions.save")}</SubmitButton>
          </ActionForm>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="font-display text-xl">{t("pro.verification.title")}</h2>
        <h3 className="mt-3 text-sm font-medium">{t("pro.verification.docs")}</h3>
        {verifs.length ? <ul className="mt-2 divide-y divide-border text-sm">{verifs.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 py-2"><span className="flex-1">{t(`pro.verification.docKinds.${v.document_kind}`)}{v.registry_ref ? ` · ${t("pro.verification.registry")} ${v.registry_ref}` : ""}</span>
            <Badge tone={v.status === "verified" ? "success" : v.status === "pending" ? "warning" : "danger"}>{t(`pro.verification.docStatus.${v.status}`)}</Badge>
            {v.reviewed_at && <span className="text-xs text-muted">{formatDateTime(v.reviewed_at, locale)}</span>}</li>
        ))}</ul> : <p className="mt-2 text-sm text-muted">{t("pro.verification.empty")}</p>}
        <div className="mt-4 flex items-center gap-2"><Badge>{t("common.comingSoon")}</Badge><p className="text-sm text-muted">{t("pro.verification.upload")}</p></div>
      </Card>
    </>
  );
}
