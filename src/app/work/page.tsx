import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";


export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("universes.work.eyebrow") + " — " + t("universes.work.title"), description: t("universes.work.lead"), alternates: { canonical: "/work" } };
}

export default async function Page() {

  return <UniversePage ns="work" universe="work" ambience="ambience-work"  />;
}
