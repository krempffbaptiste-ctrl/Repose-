import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { integrations } from "@/server/env";
import { Badge, Card, Container, PageHeader } from "@/components/ui/primitives";
import { FEATURES } from "@/lib/features";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("legal.status.title"), description: t("legal.status.description") };
}
const TONE = { real: "success", simulated: "warning", planned: "neutral" } as const;

export default async function StatusPage() {
  const { t, locale } = await getI18n();
  return (
    <Container className="max-w-4xl py-10">
      <PageHeader title={t("legal.status.title")} description={t("legal.status.description")} />
      <h2 className="mb-3 font-display text-2xl">{t("legal.status.integrations")}</h2>
      <Card className="grid gap-px overflow-hidden bg-border sm:grid-cols-3">
        {Object.entries(integrations).map(([k, v]) => <div key={k} className="flex items-center justify-between bg-surface p-4 text-sm"><span className="font-mono">{k}</span><Badge tone={v ? "success" : "neutral"}>{v ? t("legal.status.live") : t("legal.status.notConfigured")}</Badge></div>)}
      </Card>
      <h2 className="mb-3 mt-10 font-display text-2xl">{t("legal.status.features")}</h2>
      <Card className="divide-y divide-border">
        {FEATURES.map((f) => <div key={f.key} className="flex flex-wrap items-center gap-3 p-4 text-sm"><span className="min-w-0 flex-1">{locale === "fr" ? f.fr : f.en}</span><Badge tone={TONE[f.state]}>{t(`legal.status.${f.state}`)}</Badge></div>)}
      </Card>
    </Container>
  );
}
