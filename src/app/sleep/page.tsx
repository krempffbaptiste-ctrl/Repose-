import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";


export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("universes.sleep.eyebrow") + " — " + t("universes.sleep.title"), description: t("universes.sleep.lead"), alternates: { canonical: "/sleep" } };
}

export default async function Page() {

  return <UniversePage ns="sleep" universe="sleep" ambience="ambience-sleep" dark simulationNote />;
}
