import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heart, MapPin, Clock, Accessibility, Phone, Star, Map as MapIcon, Camera } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getLocation, priceGrid, resourcesFor, reviewsFor, servicesAt } from "@/server/catalog";
import { getCurrentUser } from "@/server/auth";
import { sql } from "@/server/db";
import { Alert, Badge, Card, Container } from "@/components/ui/primitives";
import { buttonVariants, Button } from "@/components/ui/button";
import { DemoBadge, SimulationBadge } from "@/components/simulation-badge";
import { formatDuration, formatMoney, tr } from "@/lib/utils";
import { toggleFavoriteAction } from "@/app/actions/favorites";
import { statusTone } from "@/components/locations/location-card";
import { env } from "@/server/env";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const loc = await getLocation(slug);
  if (!loc) return {};
  const { locale } = await getI18n();
  return {
    title: `${loc.name} — ${loc.city}`,
    description: tr(loc.description, locale),
    alternates: { canonical: `/locations/${slug}` },
    robots: loc.is_demo ? { index: false, follow: true } : undefined, // never index fictitious demo locations
  };
}

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const loc = await getLocation(slug);
  if (!loc) notFound();
  const user = await getCurrentUser();
  const [services, reviews, fav] = await Promise.all([
    servicesAt(loc.id), reviewsFor(loc.id),
    user ? sql`select 1 from favorites where user_id = ${user.id} and location_id = ${loc.id}` : Promise.resolve([]),
  ]);
  const grids = await Promise.all(services.filter((s) => s.booking_mode !== "appointment" && s.booking_mode !== "order").map(async (s) => {
    const res = await resourcesFor(loc.id, s.id);
    const cats = [...new Set(res.map((r) => r.category))];
    return { s, res, grid: await priceGrid(loc.id, s, s.booking_mode === "session" ? [] : cats, loc.timezone) };
  }));
  const amenities = [...new Set(grids.flatMap((g) => g.res.flatMap((r) => r.amenities)))];
  const acc = loc.accessibility as Record<string, unknown>;
  const allDay = DAYS.every((d) => JSON.stringify(loc.opening_hours[d]) === JSON.stringify([["00:00", "24:00"]]));
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;
  const simple = loc.tier === "essentiel"; // plain, flat hero for the low-cost tier
  const jsonLd = !loc.is_demo ? { "@context": "https://schema.org", "@type": "LocalBusiness", name: loc.name, address: { "@type": "PostalAddress", streetAddress: loc.address, addressLocality: loc.city, addressCountry: loc.country_code }, geo: { "@type": "GeoCoordinates", latitude: loc.lat, longitude: loc.lng }, url: `${env.APP_URL}/locations/${loc.slug}` } : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <section className={simple ? "ambience-essentiel text-ink" : "ambience-sleep text-ivory"}>
        <Container className="py-14">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-semibold uppercase tracking-[0.18em] ${simple ? "text-[#3F4F3F]" : "text-sand"}`}>{t(`common.locationKind.${loc.kind}`)} · {loc.city}</span>
            <Badge tone={statusTone(loc.status) as never}>{t(`common.locationStatus.${loc.status}`)}</Badge>
            {simple && <Badge tone="night">{t("common.tier.essentiel")}</Badge>}
          </div>
          <h1 className={simple ? "mt-3 text-4xl font-bold tracking-tight md:text-6xl" : "mt-3 font-display text-4xl md:text-6xl"}>{loc.name}</h1>
          <p className={`mt-3 flex items-center gap-1.5 ${simple ? "text-ink/75" : "text-ivory/80"}`}><MapPin className="h-4 w-4" aria-hidden /> {loc.address}, {loc.city}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {loc.status !== "preparing" && <Link href={`/book?location=${loc.slug}`} className={buttonVariants({ size: "lg", className: simple ? "bg-night text-ivory" : "bg-ivory text-ink" })}>{t("explore.location.book")}</Link>}
            {user && (
              <form action={toggleFavoriteAction}>
                <input type="hidden" name="locationId" value={loc.id} /><input type="hidden" name="slug" value={loc.slug} />
                <Button type="submit" variant="secondary" size="lg" className={simple ? "border-ink/20 bg-transparent text-ink hover:bg-ink/5" : "border-ivory/30 bg-transparent text-ivory hover:bg-ivory/10"}>
                  <Heart className={`h-4 w-4 ${fav.length ? "fill-current" : ""}`} aria-hidden /> {fav.length ? t("explore.location.unfavorite") : t("explore.location.favorite")}
                </Button>
              </form>
            )}
          </div>
        </Container>
      </section>

      <Container className="grid gap-8 py-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          {loc.is_demo && <Alert tone="warning" title={t("common.simulation.demo")}>{t("explore.location.demoNotice")}</Alert>}
          {simple && <Alert tone="info" title={t("essentiel.location.title")}>{t("essentiel.location.text")} <Link href="/essentiel" className="font-medium underline">{t("essentiel.location.more")}</Link></Alert>}
          {loc.status === "preparing" && <Alert tone="warning">{t("explore.location.preparingNotice")}</Alert>}
          <p className="text-lg">{tr(loc.description, locale)}</p>

          <section aria-labelledby="services">
            <h2 id="services" className="font-display text-2xl">{t("explore.location.services")} & {t("explore.location.prices").toLowerCase()}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {grids.map(({ s, res, grid }) => (
                <Card key={s.id} className="p-5">
                  <p className="text-xs font-semibold tracking-[0.16em] text-accent">{t(`common.universes.${s.universe}`)}</p>
                  <h3 className="mt-1 font-display text-xl">{tr(s.name, locale)}</h3>
                  <p className="mt-1 text-sm text-muted">{tr(s.description, locale)}</p>
                  {res.length > 0 && <p className="mt-2 text-xs text-muted">{res.length} × {[...new Set(res.map((r) => t(`common.category.${r.category}`)))].join(" · ")}</p>}
                  {grid.length > 0 && (
                    <ul className="mt-3 space-y-1 text-sm">
                      {grid.slice(0, 6).map((g) => (
                        <li key={`${g.category}-${g.durationMin}`} className="flex justify-between gap-3">
                          <span>{s.booking_mode === "session" ? t("common.labels.price") : `${formatDuration(g.durationMin, locale)}${g.category !== "standard" ? ` · ${t(`common.category.${g.category}`)}` : ""}`}</span>
                          <span className="font-medium">{g.cents === 0 ? t("common.labels.free") : formatMoney(g.cents, g.currency, locale)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {tr(s.precautions, locale) && <p className="mt-3 rounded-lg bg-surface-2 p-2.5 text-xs">{tr(s.precautions, locale)}</p>}
                </Card>
              ))}
              {services.filter((s) => s.booking_mode === "appointment" || s.booking_mode === "order").map((s) => (
                <Card key={s.id} className="p-5">
                  <p className="text-xs font-semibold tracking-[0.16em] text-accent">{t(`common.universes.${s.universe}`)}</p>
                  <h3 className="mt-1 font-display text-xl">{tr(s.name, locale)}</h3>
                  <p className="mt-1 text-sm text-muted">{tr(s.description, locale)}</p>
                  <Link className="mt-3 inline-block text-sm font-semibold underline" href={s.universe === "health" ? `/health?location=${loc.slug}` : `/food?location=${loc.slug}`}>{t("common.actions.learnMore")}</Link>
                </Card>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{t("common.labels.hypothesis")} · {t("common.labels.taxIncluded")}</p>
          </section>

          <section aria-labelledby="photos" className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5"><h2 id="photos" className="flex items-center gap-2 font-semibold"><Camera className="h-4 w-4" aria-hidden />{t("explore.location.photos")}</h2><p className="mt-2 text-sm text-muted">{t("explore.location.photosMissing")}</p></Card>
            <Card className="p-5"><h2 className="flex items-center gap-2 font-semibold"><MapIcon className="h-4 w-4" aria-hidden />{t("explore.location.floorPlan")}</h2><p className="mt-2 text-sm text-muted">{loc.floor_plan_url ? <a href={loc.floor_plan_url} className="underline">PDF</a> : t("explore.location.floorPlanMissing")}</p></Card>
          </section>

          <section aria-labelledby="reviews">
            <h2 id="reviews" className="flex items-center gap-2 font-display text-2xl">{t("explore.location.reviews")} {avg && <span className="inline-flex items-center gap-1 text-base"><Star className="h-4 w-4 fill-current" aria-hidden />{avg.toFixed(1)} ({reviews.length})</span>}</h2>
            {reviews.length ? (
              <ul className="mt-4 space-y-3">{reviews.map((r, i) => <li key={i} className="rounded-xl border border-border p-4"><p className="text-sm font-medium">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.first_name ?? "—"}</p>{r.comment && <p className="mt-1 text-sm text-muted">{r.comment}</p>}</li>)}</ul>
            ) : <p className="mt-3 text-sm text-muted">{t("explore.location.noReviews")}</p>}
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Clock className="h-4 w-4" aria-hidden />{t("explore.location.hours")}</h2>
            {allDay ? <p className="mt-2 text-sm">{t("explore.location.open24")}</p> : (
              <table className="mt-2 w-full text-sm"><tbody>
                {DAYS.map((d) => <tr key={d}><th scope="row" className="py-0.5 text-left font-normal text-muted">{t(`explore.location.days.${d}`)}</th><td className="text-right">{(loc.opening_hours[d] ?? []).map(([a, b]) => `${a}–${b}`).join(", ") || t("explore.location.closed")}</td></tr>)}
              </tbody></table>
            )}
            <p className="mt-2 text-xs text-muted">{loc.timezone}</p>
          </Card>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Accessibility className="h-4 w-4" aria-hidden />{t("explore.location.accessibility")}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {acc.step_free ? <li>✓ {t("explore.location.stepFree")}</li> : null}
              {acc.accessible_cabins ? <li>✓ {t("explore.location.accessibleCabins")}</li> : null}
              {acc.accessible_toilets ? <li>✓ {t("explore.location.accessibleToilets")}</li> : null}
              {acc.hearing_loop ? <li>✓ {t("explore.location.hearingLoop")}</li> : null}
              {acc.staff_assistance ? <li>✓ {t("explore.location.staffAssistance")}</li> : null}
            </ul>
          </Card>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4" aria-hidden />{t("explore.location.access")}</h2>
            <p className="mt-2 text-sm">{tr(loc.access_instructions, locale)}</p>
            <a className="mt-2 inline-block text-sm underline" href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=17/${loc.lat}/${loc.lng}`} target="_blank" rel="noopener noreferrer">OpenStreetMap ↗</a>
          </Card>
          {amenities.length > 0 && (
            <Card className="p-5"><h2 className="font-semibold">{t("explore.location.amenities")}</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">{amenities.map((a) => <Badge key={a}>{t(`common.amenity.${a}`)}</Badge>)}</div></Card>
          )}
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Phone className="h-4 w-4" aria-hidden />{t("explore.location.support")}</h2>
            <p className="mt-2 text-sm text-muted">{t("explore.location.supportText")}</p>
            <Link href={`/support?location=${loc.slug}`} className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-3" })}>{t("common.footer.support")}</Link>
          </Card>
          <div className="flex flex-wrap gap-2">{loc.is_demo && <DemoBadge label={t("common.simulation.demo")} />}<SimulationBadge label={t("common.simulation.iot")} /></div>
        </aside>
      </Container>
    </>
  );
}
