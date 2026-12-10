import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { listLocations } from "@/server/catalog";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { LocationCard } from "@/components/locations/location-card";

export default async function FavoritesPage() {
  const user = await requireUser("/account/favorites");
  const { t, locale } = await getI18n();
  const favs = await withUser(user.id, (tx) => tx<{ location_id: string }[]>`select location_id from favorites where user_id = ${user.id}`);
  const ids = new Set(favs.map((f) => f.location_id));
  const locs = ids.size ? (await listLocations()).filter((l) => ids.has(l.id)) : [];
  return (
    <>
      <PageHeader title={t("account.favorites.title")} />
      {!locs.length ? <EmptyState title={t("account.favorites.empty")} /> : <div className="grid gap-4 sm:grid-cols-2">{locs.map((l) => <LocationCard key={l.id} l={l} t={t} locale={locale} />)}</div>}
    </>
  );
}
