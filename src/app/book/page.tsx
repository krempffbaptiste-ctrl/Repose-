import { errKey } from "@/i18n/errors";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, Zap, Users } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getLocation, listLocations, resourcesFor, servicesAt, sessionsAt, slotsFor, todayIn, priceGrid, isLocationTier } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { Alert, Badge, Card, Container, EmptyState, Input, Label, Select } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { LocationCard } from "@/components/locations/location-card";
import { cn, formatDuration, formatMoney, formatTime, formatDateTime, tr } from "@/lib/utils";
import { zonedToUtc } from "@/lib/time";
import { addToCartAction, bookNowAction, joinWaitlistAction } from "./actions";
import { createBooking, BookingError } from "@/server/booking";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("common.nav.book"), robots: { index: false } };
}
type SP = Record<string, string | undefined>;

function qs(sp: SP, patch: SP) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) p.set(k, v);
  return `/book?${p.toString()}`;
}

function Steps({ current, t }: { current: number; t: (k: string) => string }) {
  const steps = ["location", "service", "slot", "summary"];
  return (
    <ol className="mb-8 flex flex-wrap gap-2 text-sm" aria-label={t("common.nav.steps")}>
      {steps.map((s, i) => (
        <li key={s} aria-current={i === current ? "step" : undefined} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5", i === current ? "bg-primary text-primary-foreground" : i < current ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted")}>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-background/20 text-xs">{i < current ? <Check className="h-3 w-3" aria-hidden /> : i + 1}</span>
          {t(`booking.steps.${s}`)}
        </li>
      ))}
    </ol>
  );
}

export default async function BookPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();

  // ------------------------------------------------ step 1: location
  if (!sp.location) {
    const locs = (await listLocations({ q: sp.q, universe: sp.universe, tier: isLocationTier(sp.tier) ? sp.tier : undefined })).filter((l) => l.status !== "preparing" && (!sp.service || l.services.includes(sp.service)));
    if (locs.length === 1 && sp.q) redirect(qs(sp, { location: locs[0]!.slug }));
    return (
      <Container className="py-10">
        <Steps current={0} t={t} />
        <h1 className="font-display text-3xl md:text-4xl">{t("booking.chooseLocation")}</h1>
        <form method="get" className="mt-6 flex max-w-xl gap-2">
          {sp.universe && <input type="hidden" name="universe" value={sp.universe} />}
          {isLocationTier(sp.tier) && <input type="hidden" name="tier" value={sp.tier} />}
          {sp.date && <input type="hidden" name="date" value={sp.date} />}
          {sp.service && <input type="hidden" name="service" value={sp.service} />}
          <Input name="q" defaultValue={sp.q ?? ""} placeholder={t("home.hero.wherePlaceholder")} aria-label={t("home.hero.where")} />
          <Button type="submit">{t("common.actions.search")}</Button>
        </form>
        {locs.length ? (
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {locs.map((l) => <li key={l.id} className="relative"><LocationCard l={l} t={t} locale={locale} /><Link href={qs(sp, { location: l.slug })} className="absolute inset-0 rounded-[1.25rem]" aria-label={`${t("booking.choose")} ${l.name}`} /></li>)}
          </ul>
        ) : <div className="mt-8"><EmptyState title={t("booking.noLocation")} action={<Link href="/book" className={buttonVariants({ variant: "secondary" })}>{t("common.actions.reset")}</Link>} /></div>}
      </Container>
    );
  }

  const loc = await getLocation(sp.location);
  if (!loc) redirect("/book");
  const services = (await servicesAt(loc.id)).filter((s) => !sp.universe || s.universe === sp.universe);
  const header = (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm">
      <span className="font-semibold">{loc.name}</span><span className="text-muted">{loc.city}</span>
      {loc.is_demo && <Badge tone="sand">{t("common.locationStatus.demo")}</Badge>}
      <Link href={qs({}, { universe: sp.universe })} className="ml-auto underline">{t("booking.change")}</Link>
    </div>
  );
  if (loc.status === "preparing") return <Container className="py-10">{header}<Alert tone="warning">{t("explore.location.preparingNotice")}</Alert></Container>;

  // ------------------------------------------------ step 2: service
  const service = services.find((s) => s.key === sp.service) ?? (services.length === 1 ? services[0] : undefined);
  if (!service) {
    return (
      <Container className="py-10">
        <Steps current={1} t={t} />{header}
        <h1 className="font-display text-3xl md:text-4xl">{t("booking.chooseService")}</h1>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => {
            const href = s.booking_mode === "appointment" ? `/health?location=${loc.slug}` : s.booking_mode === "order" ? `/food?location=${loc.slug}` : qs(sp, { service: s.key });
            return (
              <li key={s.id}>
                <Link href={href} className={`flex h-full flex-col rounded-[1.25rem] p-5 ambience-${s.universe} ${["sleep", "sport", "bag"].includes(s.universe) ? "text-ivory" : "text-ink"} transition hover:-translate-y-0.5`}>
                  <span className="text-xs font-semibold tracking-[0.16em]">{t(`common.universes.${s.universe}`)}</span>
                  <span className="mt-2 font-display text-2xl">{tr(s.name, locale)}</span>
                  <span className="mt-1 text-sm opacity-85">{tr(s.description, locale)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    );
  }
  if (service.booking_mode === "appointment") redirect(`/health?location=${loc.slug}`);
  if (service.booking_mode === "order") redirect(`/food?location=${loc.slug}`);

  const today = todayIn(loc.timezone);
  const date = sp.date && sp.date >= today ? sp.date : today;
  const errorMsg = sp.error ? t(errKey(sp.error)) : null;
  const serviceHeader = (
    <div className="mb-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-accent">{t(`common.universes.${service.universe}`)}</p>
      <h1 className="font-display text-3xl md:text-4xl">{tr(service.name, locale)}</h1>
      {tr(service.precautions, locale) && <div className="mt-4"><Alert tone="info">{tr(service.precautions, locale)}</Alert></div>}
    </div>
  );
  const hidden = (extra: Record<string, string | number | null | undefined>) => (
    <>
      <input type="hidden" name="locationId" value={loc.id} />
      <input type="hidden" name="serviceId" value={service.id} />
      <input type="hidden" name="returnQuery" value={new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString()} />
      {Object.entries(extra).map(([k, v]) => v != null && <input key={k} type="hidden" name={k} value={String(v)} />)}
    </>
  );

  // ------------------------------------------------ session-based (classes, gym, wellness groups)
  if (service.booking_mode === "session") {
    const sessions = (await sessionsAt(loc.id, service.universe)).filter((s) => s.service_key === service.key);
    const grid = await priceGrid(loc.id, service, [], loc.timezone);
    return (
      <Container className="py-10">
        <Steps current={2} t={t} />{header}{serviceHeader}
        {errorMsg && <div className="mb-4"><Alert tone="danger">{errorMsg}</Alert></div>}
        {sp.waitlisted && <div className="mb-4"><Alert tone="success">{t("booking.slot.waitlisted")}</Alert></div>}
        <h2 className="font-display text-2xl">{t("booking.slot.sessions")}</h2>
        {sessions.length === 0 ? <div className="mt-4"><EmptyState title={t("booking.slot.noSlots")} /></div> : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {sessions.map((s) => {
              const left = s.capacity - s.booked;
              const price = s.price_cents ?? grid[0]?.cents ?? null;
              return (
                <li key={s.id}>
                  <Card className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{tr(s.title, locale)}</p>
                        <p className="text-sm text-muted">{formatDateTime(s.starts_at, locale, loc.timezone, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} · {formatDuration(Math.round((+s.ends_at - +s.starts_at) / 60000), locale)}</p>
                        {s.coach_name && <p className="text-sm text-muted">{t("booking.slot.with", { name: s.coach_name })}</p>}
                      </div>
                      <Badge tone={left > 0 ? "sage" : "danger"}>{left > 0 ? t("booking.slot.spotsLeft", { n: left }) : t("booking.slot.full")}</Badge>
                    </div>
                    <div className="mt-auto flex flex-wrap items-end gap-2 pt-4">
                      {left > 0 ? (
                        <form action={bookNowAction} className="flex flex-wrap items-end gap-2">
                          {hidden({ classSessionId: s.id, startsAt: s.starts_at.toISOString(), durationMin: Math.round((+s.ends_at - +s.starts_at) / 60000) })}
                          <div><Label htmlFor={`q-${s.id}`} className="text-xs">{t("booking.slot.seats")}</Label><Input id={`q-${s.id}`} type="number" name="quantity" min={1} max={Math.min(left, 10)} defaultValue={1} className="h-10 w-20" /></div>
                          <Button type="submit" size="sm">{price != null ? t("booking.summary.pay", { amount: formatMoney(price, loc.currency, locale) }) : t("common.actions.bookNow")}</Button>
                          <Button type="submit" size="sm" variant="secondary" formAction={addToCartAction}>{t("booking.summary.addToCart")}</Button>
                        </form>
                      ) : user ? (
                        <form action={joinWaitlistAction}><input type="hidden" name="classSessionId" value={s.id} /><input type="hidden" name="back" value={qs(sp, {})} /><Button type="submit" size="sm" variant="secondary">{t("booking.slot.joinWaitlist")}</Button></form>
                      ) : null}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted">{t("booking.summary.policy")} {t("common.labels.hypothesis")}</p>
      </Container>
    );
  }

  const resources = (await resourcesFor(loc.id, service.id));

  // ------------------------------------------------ instant access (toilets, locker rooms)
  if (service.booking_mode === "instant_access") {
    const r = resources[0];
    const grid = await priceGrid(loc.id, service, [r?.category ?? "standard"], loc.timezone);
    const price = grid[0];
    const nowIso = new Date(Math.floor(Date.now() / 60000) * 60000).toISOString();
    return (
      <Container className="py-10">
        <Steps current={3} t={t} />{header}{serviceHeader}
        {errorMsg && <div className="mb-4"><Alert tone="danger">{errorMsg}</Alert></div>}
        <Card className="max-w-xl p-6">
          <p className="flex items-center gap-2 font-display text-2xl"><Zap className="h-5 w-5" aria-hidden />{t("booking.slot.instant")}</p>
          <p className="mt-2 text-sm text-muted">{t("booking.slot.instantText")}</p>
          <p className="mt-4 font-display text-3xl">{price ? (price.cents === 0 ? t("common.labels.free") : formatMoney(price.cents, loc.currency, locale)) : "—"}</p>
          {r && price && (
            <form action={bookNowAction} className="mt-6">
              {hidden({ resourceId: r.id, startsAt: nowIso, durationMin: service.durations_min[0] ?? 15 })}
              <Button type="submit" size="lg" className="w-full">{t("booking.slot.accessNow")}</Button>
            </form>
          )}
          <p className="mt-4 text-xs text-muted">{t("access.noPhone")}</p>
        </Card>
        <div className="mt-4"><SimulationBadge label={t("common.simulation.iot")} /></div>
      </Container>
    );
  }

  // ------------------------------------------------ exclusive slots (cabins, desks, showers, lockers, rooms)
  const durations = service.durations_min.length ? service.durations_min : [60];
  const duration = durations.includes(Number(sp.duration)) ? Number(sp.duration) : durations[0]!;
  const categories = [...new Set(resources.map((r) => r.category))];
  const shown = resources.filter((r) => !sp.category || r.category === sp.category);
  const bookable = shown.filter((r) => !["maintenance", "out_of_service", "emergency"].includes(r.status));
  const slots = await slotsFor({ locationId: loc.id, serviceId: service.id, resourceIds: bookable.map((r) => r.id), dateStr: date, durationMin: duration, timeZone: loc.timezone, hours: loc.opening_hours, buffer: service.cleaning_buffer_min });
  const grid = await priceGrid(loc.id, { ...service, durations_min: [duration] }, categories, loc.timezone);
  const priceOf = (cat: string) => grid.find((g) => g.category === cat)?.cents ?? null;
  const fromTime = sp.time && /^\d{2}:\d{2}$/.test(sp.time) ? zonedToUtc(date, sp.time, loc.timezone) : null;

  // ------------------------------------------------ summary (resource + start chosen)
  if (sp.resource && sp.start) {
    const r = resources.find((x) => x.id === sp.resource);
    let quote: Awaited<ReturnType<typeof createBooking>> | null = null;
    let qErr: string | null = null;
    if (user && r) {
      try {
        quote = await createBooking({ userId: user.id, locationId: loc.id, items: [{ serviceId: service.id, resourceId: r.id, startsAt: new Date(sp.start), durationMin: duration }], promoCode: sp.promo || null, dryRun: true });
      } catch (e) { qErr = e instanceof BookingError ? e.code : "generic"; }
    }
    const fallback = r ? priceOf(r.category) : null;
    return (
      <Container className="py-10">
        <Steps current={3} t={t} />{header}{serviceHeader}
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <Card className="p-6">
            <h2 className="font-display text-2xl">{t("booking.summary.title")}</h2>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted">{t("common.labels.location")}</dt><dd>{loc.name}</dd>
              <dt className="text-muted">{t("common.labels.service")}</dt><dd>{tr(service.name, locale)} — {r?.name} ({r && t(`common.category.${r.category}`)})</dd>
              <dt className="text-muted">{t("common.labels.date")}</dt><dd>{formatDateTime(sp.start, locale, loc.timezone, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</dd>
              <dt className="text-muted">{t("common.labels.duration")}</dt><dd>{formatDuration(duration, locale)}</dd>
            </dl>
            {service.cleaning_buffer_min > 0 && <p className="mt-3 text-xs text-muted">{t("booking.slot.buffer", { n: service.cleaning_buffer_min })}</p>}
            {qErr && <div className="mt-4"><Alert tone="danger">{t(errKey(qErr))}</Alert></div>}
            <form method="get" className="mt-6 flex items-end gap-2">
              {Object.entries(sp).filter(([k, v]) => v && k !== "promo" && k !== "error").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <div className="flex-1"><Label htmlFor="promo">{t("booking.summary.promo")}</Label><Input id="promo" name="promo" defaultValue={sp.promo ?? ""} maxLength={40} /></div>
              <Button type="submit" variant="secondary">{t("booking.summary.apply")}</Button>
            </form>
            {service.universe === "work" && (
              <p className="mt-6 text-sm text-muted"><Users className="mr-1 inline h-4 w-4" aria-hidden />{t("booking.slot.recurring")}</p>
            )}
          </Card>
          <Card className="h-fit p-6">
            <dl className="space-y-2 text-sm">
              {quote ? (
                <>
                  <div className="flex justify-between"><dt>{t("booking.summary.subtotal")}</dt><dd>{formatMoney(quote.subtotalCents ?? 0, quote.currency, locale)}</dd></div>
                  {(quote.discountCents ?? 0) > 0 && <div className="flex justify-between text-success"><dt>{t("booking.summary.discount")}</dt><dd>−{formatMoney(quote.discountCents ?? 0, quote.currency, locale)}</dd></div>}
                  <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>{t("booking.summary.total")}</dt><dd>{formatMoney(quote.totalCents, quote.currency, locale)}</dd></div>
                  <div className="flex justify-between text-xs text-muted"><dt>{t("booking.summary.vat")}</dt><dd>{formatMoney(quote.taxCents ?? 0, quote.currency, locale)}</dd></div>
                </>
              ) : fallback != null && <div className="flex justify-between text-base font-semibold"><dt>{t("booking.summary.total")}</dt><dd>{formatMoney(fallback, loc.currency, locale)}</dd></div>}
            </dl>
            <p className="mt-4 text-xs text-muted">{t("booking.summary.policy")} {t("booking.summary.hold")}</p>
            {user ? (
              <form action={bookNowAction} className="mt-5 space-y-3">
                {hidden({ resourceId: sp.resource, startsAt: sp.start, durationMin: duration, promo: sp.promo })}
                {service.universe === "work" && (
                  <div><Label htmlFor="weeks" className="text-xs">{t("booking.slot.recurringCount")}</Label>
                    <Select id="weeks" name="weeks" defaultValue="1">{[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}</Select></div>
                )}
                <Button type="submit" size="lg" className="w-full" disabled={!!qErr}>{quote && quote.totalCents === 0 ? t("booking.summary.confirmFree") : t("booking.summary.pay", { amount: quote ? formatMoney(quote.totalCents, quote.currency, locale) : "" })}</Button>
                <Button type="submit" variant="secondary" className="w-full" formAction={addToCartAction} disabled={!!qErr}>{t("booking.summary.addToCart")}</Button>
              </form>
            ) : (
              <Link href={`/auth/login?next=${encodeURIComponent(qs(sp, {}))}`} className={buttonVariants({ size: "lg", className: "mt-5 w-full" })}>{t("booking.summary.loginToBook")}</Link>
            )}
            <div className="mt-4"><SimulationBadge label={t("common.simulation.payment")} /></div>
          </Card>
        </div>
      </Container>
    );
  }

  // ------------------------------------------------ slot picker
  return (
    <Container className="py-10">
      <Steps current={2} t={t} />{header}{serviceHeader}
      {errorMsg && <div className="mb-4"><Alert tone="danger">{errorMsg}</Alert></div>}
      <form method="get" className="mb-6 grid gap-3 rounded-[1.25rem] border border-border bg-surface p-4 sm:grid-cols-4">
        {["location", "service", "universe"].map((k) => sp[k] && <input key={k} type="hidden" name={k} value={sp[k]} />)}
        <div><Label htmlFor="date">{t("booking.slot.date")}</Label><Input id="date" type="date" name="date" min={today} defaultValue={date} /></div>
        <div><Label htmlFor="duration">{t("booking.slot.duration")}</Label>
          <Select id="duration" name="duration" defaultValue={String(duration)}>{durations.map((d) => <option key={d} value={d}>{formatDuration(d, locale)}</option>)}</Select></div>
        {categories.length > 1 ? (
          <div><Label htmlFor="category">{t("booking.slot.category")}</Label>
            <Select id="category" name="category" defaultValue={sp.category ?? ""}><option value="">{t("booking.slot.allCategories")}</option>{categories.map((c) => <option key={c} value={c}>{t(`common.category.${c}`)}</option>)}</Select></div>
        ) : <div />}
        <div className="flex items-end"><Button type="submit" variant="secondary" className="w-full">{t("common.actions.apply")}</Button></div>
      </form>
      <ul className="space-y-4">
        {shown.map((r) => {
          const free = (slots[r.id] ?? []).filter((s) => !fromTime || s >= fromTime);
          const price = priceOf(r.category);
          const unavailable = ["maintenance", "out_of_service", "emergency"].includes(r.status);
          return (
            <li key={r.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{r.name} <span className="text-sm font-normal text-muted">· {t(`common.category.${r.category}`)}{r.dimensions_cm ? ` · ${r.dimensions_cm} cm` : ""}{r.capacity > 1 ? ` · ${t("booking.slot.capacity", { n: r.capacity })}` : ""}</span></p>
                    <div className="mt-1.5 flex flex-wrap gap-1">{r.amenities.slice(0, 6).map((a) => <Badge key={a}>{t(`common.amenity.${a}`)}</Badge>)}</div>
                  </div>
                  <div className="text-right">{price != null && <p className="font-display text-2xl">{formatMoney(price, loc.currency, locale)}</p>}<p className="text-xs text-muted">{formatDuration(duration, locale)}</p></div>
                </div>
                {unavailable ? <p className="mt-3 text-sm text-warning">{t("booking.slot.outOfService")} ({t(`common.resourceStatus.${r.status}`)})</p> : free.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">{t("booking.slot.noSlots")}</p>
                ) : (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">{t("booking.slot.freeFrom")}</p>
                    <div className="flex flex-wrap gap-2">
                      {free.slice(0, 24).map((s, i) => (
                        <Link key={s.toISOString()} href={qs(sp, { date, duration: String(duration), resource: r.id, start: s.toISOString() })}
                          className={cn("rounded-full border px-3 py-1.5 text-sm transition hover:border-foreground", i === 0 && date === today ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                          {i === 0 && date === today ? `${t("booking.slot.now")} · ` : ""}{formatTime(s, locale, loc.timezone)}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted">{t("common.labels.hypothesis")} · {t("common.labels.taxIncluded")} · {loc.timezone}</p>
    </Container>
  );
}
