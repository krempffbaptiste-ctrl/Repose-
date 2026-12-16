import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { isLocationTier, listLocations, LOCATION_TIERS } from "@/server/catalog";
import { Container, PageHeader, EmptyState, Select, Input, Label } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { MapLoader } from "@/components/map/map-loader";
import { LocationCard } from "@/components/locations/location-card";
import { UNIVERSES } from "@/lib/universes";
import { sql } from "@/server/db";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("explore.title"), description: t("explore.description") };
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const filters = { q: sp.q, country: sp.country || undefined, kind: sp.kind || undefined, tier: isLocationTier(sp.tier) ? sp.tier : undefined, universe: sp.universe || undefined, status: sp.status || undefined, accessible: sp.accessible === "1" };
  const [locations, countries] = await Promise.all([listLocations(filters), sql<{ country_code: string }[]>`select distinct country_code from locations order by 1`]);
  const points = locations.map((l) => ({ slug: l.slug, name: l.name, lat: l.lat, lng: l.lng, status: l.status, statusLabel: t(`common.locationStatus.${l.status}`), city: l.city, isDemo: l.is_demo }));
  const regionNames = new Intl.DisplayNames([locale], { type: "region" });
  const kinds = ["airport", "train_station", "campus", "mall", "hotel", "highway_rest_area", "city_center", "corporate_site", "parking"];
  return (
    <Container className="py-10">
      <PageHeader title={t("explore.title")} description={t("explore.description")} />
      <form method="get" className="mb-6 grid gap-3 rounded-[1.25rem] border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1fr_auto_auto]">
        <div><Label htmlFor="q">{t("explore.filters.q")}</Label><Input id="q" name="q" defaultValue={sp.q ?? ""} /></div>
        <div><Label htmlFor="country">{t("explore.filters.country")}</Label>
          <Select id="country" name="country" defaultValue={sp.country ?? ""}><option value="">{t("explore.filters.all")}</option>{countries.map((c) => <option key={c.country_code} value={c.country_code}>{regionNames.of(c.country_code)}</option>)}</Select></div>
        <div><Label htmlFor="kind">{t("explore.filters.kind")}</Label>
          <Select id="kind" name="kind" defaultValue={sp.kind ?? ""}><option value="">{t("explore.filters.all")}</option>{kinds.map((k) => <option key={k} value={k}>{t(`common.locationKind.${k}`)}</option>)}</Select></div>
        <div><Label htmlFor="tier">{t("explore.filters.tier")}</Label>
          <Select id="tier" name="tier" defaultValue={isLocationTier(sp.tier) ? sp.tier : ""}><option value="">{t("explore.filters.all")}</option>{LOCATION_TIERS.map((k) => <option key={k} value={k}>{t(`common.tier.${k}`)}</option>)}</Select></div>
        <div><Label htmlFor="universe">{t("explore.filters.universe")}</Label>
          <Select id="universe" name="universe" defaultValue={sp.universe ?? ""}><option value="">{t("explore.filters.all")}</option>{UNIVERSES.map((u) => <option key={u.key} value={u.key}>{t(`common.universes.${u.key}`)}</option>)}</Select></div>
        <div><Label htmlFor="status">{t("explore.filters.status")}</Label>
          <Select id="status" name="status" defaultValue={sp.status ?? ""}><option value="">{t("explore.filters.all")}</option>{["open", "preparing", "partner", "demo"].map((s) => <option key={s} value={s}>{t(`common.locationStatus.${s}`)}</option>)}</Select></div>
        <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" name="accessible" value="1" defaultChecked={sp.accessible === "1"} className="h-4 w-4" /> {t("explore.filters.accessible")}</label>
        <div className="flex items-end"><Button type="submit" className="w-full">{t("explore.filters.apply")}</Button></div>
      </form>
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <MapLoader points={points} height={560} ariaLabel={t("explore.title")} />
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-muted" aria-label={t("explore.legend")}>
            {[["#2F6B3A", "open"], ["#101D30", "partner"], ["#8A5A00", "preparing"], ["#5F7360", "demo"]].map(([c, s]) => (
              <span key={s} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: c }} />{t(`common.locationStatus.${s}`)}</span>
            ))}
          </p>
        </div>
        <section aria-live="polite">
          <p className="mb-3 text-sm text-muted">{t("explore.filters.results", { n: locations.length })}</p>
          {locations.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{locations.map((l) => <li key={l.id}><LocationCard l={l} t={t} locale={locale} /></li>)}</ul>
          ) : <EmptyState title={t("explore.empty")} description={t("explore.emptyHint")} />}
        </section>
      </div>
    </Container>
  );
}
