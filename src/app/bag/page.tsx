import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";
import { lockerSizes } from "@/server/universes-catalog";


export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("universes.bag.eyebrow") + " — " + t("universes.bag.title"), description: t("universes.bag.lead"), alternates: { canonical: "/bag" } };
}

export default async function Page() {
  const { t } = await getI18n();
  const sizes = await lockerSizes();

  return <UniversePage ns="bag" universe="bag" ambience="ambience-bag" dark simulationNote>
    <section className="mt-16"><h2 className="font-display text-3xl">{t("universes.bag.sizes")}</h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{sizes.map((s) => <li key={s.size} className="rounded-[1.25rem] border border-border bg-surface p-5"><p className="font-display text-2xl">{t(`common.category.${s.size}`)}</p><p className="mt-1 text-sm text-muted">{s.dimensions_cm} cm</p></li>)}</ul>
    </section>
  </UniversePage>;
}
