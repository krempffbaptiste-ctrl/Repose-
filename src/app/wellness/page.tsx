import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";
import { SessionsList } from "@/components/universe/sessions-list";


export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("universes.wellness.eyebrow") + " — " + t("universes.wellness.title"), description: t("universes.wellness.lead"), alternates: { canonical: "/wellness" } };
}

export default async function Page() {

  return <UniversePage ns="wellness" universe="wellness" ambience="ambience-wellness" precautions><SessionsList universe="wellness" /></UniversePage>;
}
