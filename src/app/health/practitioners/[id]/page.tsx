import { emergencyKey } from "@/lib/emergency";
import { errKey as errorKey } from "@/i18n/errors";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { getPractitioner, hasHealthConsent, practitionerSlots, BOOKING_HORIZON_DAYS } from "@/server/health";
import { Alert, Badge, Card, Container, Input, Label } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { SubmitButton } from "@/components/forms";
import { formatDateTime, formatMoney, formatTime, tr } from "@/lib/utils";
import { localDateStr } from "@/lib/time";
import { bookAppointmentAction, healthConsentAction } from "../../actions";

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string; start?: string; error?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPractitioner((await params).id);
  const { t } = await getI18n();
  if (!p) return { title: t("health.profile.notFound") };
  return { title: `${p.display_name} — ${t(`health.professions.${p.profession}`)}`, robots: p.is_demo ? { index: false } : undefined };
}

export default async function PractitionerPage({ params, searchParams }: Params) {
  const { id } = await params;
  const sp = await searchParams;
  const p = await getPractitioner(id);
  if (!p) notFound();
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();
  const tz = p.timezone ?? "Europe/Paris";
  const today = localDateStr(new Date(), tz);
  const maxDate = localDateStr(new Date(Date.now() + BOOKING_HORIZON_DAYS * 86_400_000), tz);
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) && sp.date >= today && sp.date <= maxDate ? sp.date : today;
  const slots = await practitionerSlots(p.id, date);
  const chosen = sp.start ? slots.find((s) => s.start.toISOString() === new Date(sp.start!).toISOString()) : undefined;
  const consent = user ? await hasHealthConsent(user.id) : false;
  const errKey = sp.error ? (["consent_required", "forbidden"].includes(sp.error) ? `health.errors.${sp.error}` : errorKey(sp.error)) : null;
  const langName = (l: string) => { try { return new Intl.DisplayNames([locale], { type: "language" }).of(l) ?? l; } catch { return l; } };
  const qs = (o: Record<string, string>) => `?${new URLSearchParams(o).toString()}`;

  return (
    <Container className="py-10">
      <Link href="/health" className="text-sm underline underline-offset-4">← {t("health.search.title")}</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_420px]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t(`health.professions.${p.profession}`)}</p>
          <h1 className="mt-2 font-display text-4xl">{p.display_name}</h1>
          <div className="mt-3 flex flex-wrap gap-2">{p.is_demo ? <Badge tone="sand">{t("health.search.verifiedDemo")}</Badge> : <Badge tone="success">{t("health.search.verified")}</Badge>}{p.is_demo && <Badge tone="sand">{t("health.search.demo")}</Badge>}</div>
          {p.is_demo && <div className="mt-4"><Alert>{t("health.profile.demoNote")}</Alert></div>}
          <h2 className="mt-8 font-display text-xl">{t("health.profile.about")}</h2>
          <p className="mt-2 whitespace-pre-line text-muted">{tr(p.bio, locale) || "—"}</p>
          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">{t("health.profile.where")}</dt><dd>{p.location_slug ? <Link className="underline underline-offset-4" href={`/locations/${p.location_slug}`}>{p.location_name}</Link> : "—"}{p.city ? `, ${p.city}` : ""}</dd></div>
            <div><dt className="text-muted">{t("health.profile.languages")}</dt><dd>{p.languages.map(langName).join(", ")}</dd></div>
            <div><dt className="text-muted">{t("common.labels.duration")}</dt><dd>{t("health.search.consultation", { min: p.consultation_min })}</dd></div>
            <div><dt className="text-muted">{t("common.labels.price")}</dt><dd>{formatMoney(p.fee_cents, p.currency, locale)}</dd></div>
          </dl>
          <h2 className="mt-8 font-display text-xl">{t(p.is_demo ? "health.profile.verificationsDemo" : "health.profile.verifications")}</h2>
          <ul className="mt-2 space-y-1 text-sm">{p.verifications.map((v, i) => <li key={i}>{p.is_demo ? "• " : "✓ "}{t(`health.profile.docKinds.${v.document_kind}`)}{v.reviewed_at && !p.is_demo ? ` — ${t("health.profile.verifiedOn", { date: formatDateTime(v.reviewed_at, locale, tz, { day: "numeric", month: "long", year: "numeric" }) })}` : ""}</li>)}</ul>
          <div className="mt-8 space-y-3"><Alert tone="warning" title={t("health.universe.emergencyTitle")}>{t(emergencyKey(p.country_code))}</Alert><Alert>{t("health.universe.payOnSite")}</Alert></div>
        </div>

        <Card className="h-fit p-5 lg:sticky lg:top-24">
          {errKey && <div className="mb-4"><Alert tone="danger">{t(errKey)}</Alert></div>}
          <form className="flex items-end gap-2">
            <div className="flex-1"><Label htmlFor="date">{t("health.profile.chooseDate")}</Label><Input id="date" type="date" name="date" min={today} max={maxDate} defaultValue={date} /></div>
            <Button type="submit" variant="secondary">{t("common.actions.search")}</Button>
          </form>
          <h2 className="mt-5 text-sm font-medium">{t("health.profile.slots")}</h2>
          {!slots.length ? <p className="mt-2 text-sm text-muted">{t("health.profile.noSlots")}</p> : (
            <ul className="mt-2 grid grid-cols-3 gap-2">
              {slots.map((s) => { const iso = s.start.toISOString(); const active = chosen?.start.toISOString() === iso; return (
                <li key={iso}><Link href={qs({ date, start: iso })} scroll={false} aria-current={active ? "true" : undefined} className={buttonVariants({ variant: active ? "primary" : "secondary", size: "sm", className: "w-full" })}>{formatTime(s.start, locale, tz)}</Link></li>
              ); })}
            </ul>
          )}
          {chosen && (
            <div className="mt-6 border-t border-border pt-5">
              <h2 className="font-display text-lg">{t("health.profile.confirmTitle")}</h2>
              <p className="mt-2 text-sm">{t("health.profile.confirmText", { date: formatDateTime(chosen.start, locale, tz, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }), name: p.display_name, amount: formatMoney(p.fee_cents, p.currency, locale) })}</p>
              <p className="mt-2 text-xs text-muted">{t("health.profile.reasonNote")}</p>
              {!user ? <Link href={`/auth/login?next=${encodeURIComponent(`/health/practitioners/${p.id}${qs({ date, start: chosen.start.toISOString() })}`)}`} className={buttonVariants({ className: "mt-4 w-full" })}>{t("health.profile.loginToBook")}</Link>
                : !consent ? (
                  <form action={healthConsentAction} className="mt-4 rounded-xl bg-surface-2 p-4">
                    <input type="hidden" name="practitionerId" value={p.id} /><input type="hidden" name="date" value={date} /><input type="hidden" name="start" value={chosen.start.toISOString()} />
                    <h3 className="font-medium">{t("health.consent.title")}</h3>
                    <p className="mt-2 text-xs text-muted">{t("health.consent.text")}</p>
                    <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" required className="mt-0.5 h-4 w-4" />{t("health.consent.required")}</label>
                    <SubmitButton className="mt-3 w-full">{t("health.consent.accept")}</SubmitButton>
                  </form>
                ) : (
                  <form action={bookAppointmentAction} className="mt-4">
                    <input type="hidden" name="practitionerId" value={p.id} /><input type="hidden" name="date" value={date} /><input type="hidden" name="start" value={chosen.start.toISOString()} />
                    <SubmitButton className="w-full">{t("health.profile.confirm")}</SubmitButton>
                  </form>
                )}
            </div>
          )}
        </Card>
      </div>
    </Container>
  );
}
