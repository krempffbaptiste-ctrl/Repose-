import Link from "next/link";
import { MapPin, Accessibility } from "lucide-react";
import type { LocationSummary } from "@/server/catalog";
import type { TFn } from "@/i18n/translate";
import { Badge } from "@/components/ui/primitives";
import { formatMoney, tr } from "@/lib/utils";

export function statusTone(status: string) {
  return status === "open" ? "success" : status === "preparing" ? "warning" : status === "partner" ? "night" : "sand";
}

export function LocationCard({ l, t, locale }: { l: LocationSummary; t: TFn; locale: string }) {
  const amb = l.tier === "essentiel" ? "ambience-essentiel" : l.universes.includes("sleep") ? "ambience-sleep" : l.universes.includes("work") ? "ambience-work" : "ambience-wellness";
  return (
    <Link href={`/locations/${l.slug}`} className="group flex flex-col overflow-hidden rounded-[1.25rem] border border-border bg-surface transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`relative h-32 ${amb}`}>
        <div className="absolute left-3 top-3 flex gap-1.5">
          <Badge tone={statusTone(l.status) as never}>{t(`common.locationStatus.${l.status}`)}</Badge>
          {l.is_demo && l.status !== "demo" && <Badge tone="sand">{t("common.locationStatus.demo")}</Badge>}
          {l.tier === "essentiel" && <Badge tone="night">{t("common.tier.essentiel")}</Badge>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">{t(`common.locationKind.${l.kind}`)} · {l.city}</p>
        <h2 className="mt-1 font-display text-xl">{l.name}</h2>
        <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="h-3.5 w-3.5" aria-hidden />{l.address}</p>
        <p className="mt-3 line-clamp-2 text-sm text-muted">{tr(l.description, locale)}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {l.universes.map((u) => <Badge key={u} tone="neutral">{t(`common.universes.${u}`).replace("RIPOSE ", "")}</Badge>)}
          {Boolean(l.accessibility?.step_free) && <Badge tone="sage"><Accessibility className="h-3 w-3" aria-hidden />{t("explore.location.stepFree")}</Badge>}
        </div>
        <p className="mt-auto pt-4 text-sm font-medium">
          {l.status === "preparing" ? t("explore.card.notBookable") : l.min_sleep_price != null ? t("explore.card.fromPrice", { price: formatMoney(l.min_sleep_price, l.currency, locale) }) : t("explore.card.view")}
        </p>
      </div>
    </Link>
  );
}
