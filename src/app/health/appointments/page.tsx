import { emergencyKey } from "@/lib/emergency";
import { errKey } from "@/i18n/errors";
import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myAppointments, type AppointmentRow } from "@/server/health";
import { Alert, Badge, Card, Container, EmptyState, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { formatDateTime, formatMoney } from "@/lib/utils";
import { cancelAppointmentAction } from "../actions";

export const metadata: Metadata = { robots: { index: false } };

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ booked?: string; cancelled?: string; error?: string }> }) {
  const user = await requireUser("/health/appointments");
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const all = await myAppointments(user.id);
  const now = Date.now();
  const upcoming = all.filter((a) => a.ends_at.getTime() > now && ["confirmed", "pending_payment"].includes(a.status)).reverse();
  const past = all.filter((a) => !upcoming.includes(a));
  const row = (a: AppointmentRow, canCancel: boolean) => (
    <li key={a.id}>
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{a.practitioner_name} · <span className="font-normal text-muted">{t(`health.professions.${a.profession}`)}</span></p>
          <p className="text-sm text-muted">{formatDateTime(a.starts_at, locale, a.timezone, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · <Link className="underline underline-offset-4" href={`/locations/${a.location_slug}`}>{a.location_name}</Link></p>
          <p className="text-xs text-muted">{formatMoney(a.price_cents, a.currency, locale)} — {t("health.universe.payOnSite")}</p>
        </div>
        <Badge tone={a.status === "confirmed" ? "success" : "neutral"}>{t(`health.appointments.status.${a.status}`)}</Badge>
        {a.is_demo && <Badge tone="sand">{t("health.search.demo")}</Badge>}
        {canCancel && (
          <details className="w-full sm:w-auto">
            <summary className="cursor-pointer text-sm underline underline-offset-4">{t("health.appointments.cancel")}</summary>
            <form action={cancelAppointmentAction} className="mt-2"><input type="hidden" name="appointmentId" value={a.id} /><SubmitButton variant="danger">{t("health.appointments.cancelConfirm")}</SubmitButton></form>
          </details>
        )}
      </Card>
    </li>
  );
  return (
    <Container className="py-10">
      <PageHeader eyebrow={t("health.universe.eyebrow")} title={t("health.appointments.title")}>
        <Link href="/health" className={buttonVariants({ variant: "secondary" })}>{t("health.universe.find")}</Link>
      </PageHeader>
      <div className="mb-6 space-y-3">
        {sp.booked && <Alert tone="success">{t("health.appointments.booked")}</Alert>}
        {sp.cancelled && <Alert tone="success">{t("health.appointments.cancelled")}</Alert>}
        {sp.error && <Alert tone="danger">{t(errKey(sp.error))}</Alert>}
        {[...new Set(all.map((a) => emergencyKey(a.country_code)))].map((k) => <Alert key={k} tone="warning">{t(k)}</Alert>)}
        {!all.length && <Alert tone="warning">{t("health.universe.emergency")}</Alert>}
      </div>
      {!all.length && <EmptyState title={t("health.appointments.empty")} />}
      {upcoming.length > 0 && <><h2 className="mb-3 font-display text-xl">{t("health.appointments.upcoming")}</h2><ul className="mb-8 space-y-3">{upcoming.map((a) => row(a, a.starts_at.getTime() > now))}</ul></>}
      {past.length > 0 && <><h2 className="mb-3 font-display text-xl">{t("health.appointments.past")}</h2><ul className="space-y-3">{past.map((a) => row(a, false))}</ul></>}
    </Container>
  );
}
