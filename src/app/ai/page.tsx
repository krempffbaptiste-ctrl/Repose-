import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { integrations } from "@/server/env";
import { listLocations } from "@/server/catalog";
import { Container, PageHeader } from "@/components/ui/primitives";
import { SimulationBadge } from "@/components/simulation-badge";
import { AiPlanner } from "./planner";
import aiMessages from "@/i18n/messages/ai";
import type { TFn } from "@/i18n/translate";

/** Resolve a whole message subtree (keys from EN) through t(), for client components. */
function subtree(t: TFn, prefix: string, shape: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(shape).map(([k, v]) => [k, typeof v === "string" ? t(`${prefix}.${k}`) : subtree(t, `${prefix}.${k}`, v as Record<string, unknown>)]));
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: "RIPOSE AI", description: t("ai.intro") };
}

export default async function AiPage() {
  const { t, locale } = await getI18n();
  const user = await getCurrentUser();
  const locations = (await listLocations()).filter((l) => l.status !== "preparing").map((l) => ({ slug: l.slug, name: l.name }));
  const l = subtree(t, "ai", aiMessages.en) as Record<string, string> & { issues: Record<string, string>; kinds: Record<string, string> };
  return (
    <Container className="py-10">
      <PageHeader eyebrow={t("ai.eyebrow")} title={t("ai.title")} description={t("ai.intro")} />
      {!integrations.ai && <div className="mb-6"><SimulationBadge label={t("common.simulation.ai")} /></div>}
      <AiPlanner l={l} locale={locale} locations={locations} signedIn={!!user} />
      <p className="mt-10 max-w-2xl text-sm text-muted">{t("ai.business")}</p>
    </Container>
  );
}
