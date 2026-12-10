import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { permittedLocationIds } from "@/server/auth";
import { sql } from "@/server/db";
import { Badge, Card, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { guard } from "../guard";

export default async function AdminLocations() {
  const { user, held } = await guard(["catalog.manage", "locations.create"], "/admin/locations");
  const { t } = await getI18n();
  const ids = await permittedLocationIds(user.id, "catalog.manage");
  const locs = ids.length ? await sql<{ id: string; name: string; city: string; country_code: string; status: string; is_demo: boolean; resources: number }[]>`
    select l.id, l.name, l.city, l.country_code, l.status, l.is_demo, (select count(*)::int from resources r where r.location_id = l.id) as resources
    from locations l where l.id = any(${ids}::uuid[]) order by l.name` : [];
  return (
    <>
      <PageHeader title={t("admin.locations.title")}>{held.has("locations.create") && <Link href="/admin/locations/new" className={buttonVariants()}>{t("admin.locations.create")}</Link>}</PageHeader>
      <Card className="divide-y divide-border">
        {locs.map((l) => (
          <Link key={l.id} href={`/admin/locations/${l.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-surface-2">
            <div className="min-w-0 flex-1"><p className="font-medium">{l.name}</p><p className="text-sm text-muted">{l.city} · {l.country_code} · {l.resources} {t("admin.locations.resources").toLowerCase()}</p></div>
            <Badge tone={l.is_demo ? "sand" : l.status === "open" ? "success" : "neutral"}>{t(`common.locationStatus.${l.status}`)}</Badge>
          </Link>
        ))}
      </Card>
    </>
  );
}
