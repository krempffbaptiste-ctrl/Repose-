import type { Metadata } from "next";
import { Accessibility, DoorOpen, KeyRound } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { UniversePage } from "@/components/universe/universe-page";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: `${t("universes.access.eyebrow")} — ${t("universes.access.title")}`, description: t("universes.access.lead"), alternates: { canonical: "/access-spaces" } };
}

export default async function Page() {
  const { t } = await getI18n();
  const blocks = [
    [Accessibility, "prm", "prmText"],
    [KeyRound, "noPhone", "noPhoneText"],
    [DoorOpen, "safety", "safetyText"],
  ] as const;
  return (
    <UniversePage ns="access" universe="access" ambience="ambience-access" stepCount={10} simulationNote>
      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {blocks.map(([Icon, title, text]) => (
          <li key={title} className="rounded-[1.25rem] border border-border bg-surface p-6">
            <Icon className="h-6 w-6 text-accent" aria-hidden />
            <h3 className="mt-3 font-display text-xl">{t(`universes.access.${title}`)}</h3>
            <p className="mt-2 text-sm text-muted">{t(`universes.access.${text}`)}</p>
          </li>
        ))}
      </ul>
    </UniversePage>
  );
}
