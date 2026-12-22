import { requireUser } from "@/server/auth";
import { integrations } from "@/server/env";
import { getI18n } from "@/i18n/server";
import type { Key } from "@/i18n";
import { FEATURES, type FeatureKey } from "@/lib/features";
import { Card, PageHeader, type Tone, Badge } from "@/components/ui";
const TONE: Record<string, Tone> = { real: "ok", simulated: "warn", planned: "neutral" };
export default async function Status() {
  await requireUser({ allowUnenrolled: true }); const { t } = await getI18n();
  const state = (k: FeatureKey) => (k === "email" && integrations.email ? "real" : FEATURES[k]);
  const keys = Object.keys(FEATURES) as FeatureKey[];
  return <><PageHeader title={t("nav.status")} sub={t("status.sub")} /><div className="grid gap-4 lg:grid-cols-3">{(["real", "simulated", "planned"] as const).map((s) => <Card key={s} title={<Badge tone={TONE[s]}>{t(`feature.state.${s}` as Key)}</Badge>}><ul className="space-y-2 text-sm">{keys.filter((k) => state(k) === s).map((k) => <li key={k}>{t(`feature.${k}` as Key)}</li>)}</ul></Card>)}</div></>;
}
