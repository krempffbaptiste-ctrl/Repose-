import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";
import { SessionsList } from "@/components/universe/sessions-list";
import { buttonVariants } from "@/components/ui/button";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `${t("universes.sport.eyebrow")} — ${t("universes.sport.title")}`, description: t("universes.sport.lead"), alternates: { canonical: "/sport" } };
}

export default async function Page() {
  const { t } = await getI18n();
  return (
    <UniversePage ns="sport" universe="sport" ambience="ambience-sport" dark precautions>
      <SessionsList universe="sport" />
      <div className="mt-6"><Link href="/account/sport" className={buttonVariants({ variant: "secondary" })}>{t("universes.sport.dashboard")}</Link></div>
    </UniversePage>
  );
}
