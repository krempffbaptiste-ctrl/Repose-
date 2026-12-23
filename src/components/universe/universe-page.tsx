import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Check, ShieldAlert } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { universeOffer } from "@/server/universes-catalog";
import { Container, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LocationCard } from "@/components/locations/location-card";
import { DemoBadge, SimulationBadge } from "@/components/simulation-badge";
import { formatDuration, formatMoney, tr } from "@/lib/utils";

type Props = {
  /** messages key under `universes.*` */
  ns: "sleep" | "work" | "wellness" | "sport" | "access" | "bag";
  /** DB universe key */
  universe: string;
  ambience: string;
  dark?: boolean;
  stepCount?: number;
  precautions?: boolean;
  simulationNote?: boolean;
  /** extra sections rendered after "how it works" */
  children?: ReactNode;
  /** extra sections rendered at the top of the content (after the intro) */
  top?: ReactNode;
};

/** Shared landing template for a RIPOSE universe. All services, prices and locations come from the database. */
export async function UniversePage({ ns, universe, ambience, dark, stepCount = 4, precautions, simulationNote, children, top }: Props) {
  const { t, locale } = await getI18n();
  const { locations, services, prices } = await universeOffer(universe);
  const k = (key: string) => `universes.${ns}.${key}`;
  const s = (key: string) => `universes.shared.${key}`;
  const bookHref = `/book?universe=${universe}`;

  return (
    <>
      <section className={`${ambience} ${dark ? "text-paper" : "text-ink"}`}>
        <Container className="py-20 md:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] opacity-80">{t(k("eyebrow"))}</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight md:text-6xl">{t(k("title"))}</h1>
          <p className="mt-5 max-w-2xl text-lg opacity-90">{t(k("lead"))}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={bookHref} className={cn(buttonVariants({ size: "lg" }), dark ? "bg-paper text-ink" : "bg-night text-paper")}>{t(s("book"))} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <a href="#where" className={cn(buttonVariants({ size: "lg", variant: "ghost" }), dark ? "text-paper hover:bg-white/10" : "text-ink hover:bg-ink/10")}>{t(s("where"))}</a>
          </div>
        </Container>
      </section>

      <Container className="py-14 md:py-20">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
          <p className="text-lg leading-relaxed">{t(k("intro"))}</p>
          <div>
            <h2 className="font-display text-2xl">{t(s("highlights"))}</h2>
            <ul className="mt-4 space-y-3">
              {[1, 2, 3, 4].map((i) => <li key={i} className="flex gap-3 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{t(k(`highlights.h${i}`))}</li>)}
            </ul>
            {simulationNote && <div className="mt-5"><SimulationBadge label={t("common.simulation.iot")} /><p className="mt-2 text-xs text-muted">{t(s("simulationNote"))}</p></div>}
          </div>
        </div>
        {top}

        {precautions && (
          <div className="mt-12 flex gap-4 rounded-[1.25rem] border border-warning/40 bg-warning/5 p-6">
            <ShieldAlert className="h-6 w-6 shrink-0 text-warning" aria-hidden />
            <div><h2 className="font-display text-xl">{t(s("precautions"))}</h2><p className="mt-2 text-sm">{t(k("precautionsText"))}</p></div>
          </div>
        )}

        <h2 className="mt-16 font-display text-3xl">{t(s("services"))}</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((sv) => {
            const rows = prices.filter((p) => p.serviceKey === sv.key && p.grid.length);
            return (
              <li key={sv.key} className="flex flex-col rounded-[1.25rem] border border-border bg-surface p-5">
                <h3 className="font-display text-xl">{tr(sv.name, locale)}</h3>
                <p className="mt-2 flex-1 text-sm text-muted">{tr(sv.description, locale)}</p>
                <p className="mt-3 text-xs text-muted">{t(s("durations"))} : {sv.durations_min.length ? sv.durations_min.map((d) => formatDuration(d, locale)).join(" · ") : t(s("onRequest"))}</p>
                {tr(sv.precautions, locale) && <p className="mt-2 text-xs text-warning">{tr(sv.precautions, locale)}</p>}
                {rows.length > 0 && (
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium">{t(s("prices"))}</summary>
                    <ul className="mt-2 space-y-2">
                      {rows.map((r) => (
                        <li key={r.locationSlug}>
                          <Link href={`/locations/${r.locationSlug}`} className="font-medium underline-offset-4 hover:underline">{r.locationName}</Link>{r.isDemo && <DemoBadge className="ml-2" label={t("common.locationStatus.demo")} />}
                          <p className="text-muted">{r.grid.map((g) => `${g.category !== "standard" ? `${t(`common.category.${g.category}`)} ` : ""}${formatDuration(g.durationMin, locale)} ${formatMoney(g.cents, g.currency, locale)}`).join(" · ")}</p>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <Link href={`/book?universe=${universe}&service=${encodeURIComponent(sv.key)}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">{t(s("book"))} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-muted">{t(s("pricesNote"))}</p>

        <h2 className="mt-16 font-display text-3xl">{stepCount > 4 ? t(k("tenSteps")) : t(s("how"))}</h2>
        <ol className={`mt-6 grid gap-4 ${stepCount > 4 ? "sm:grid-cols-2 lg:grid-cols-5" : "md:grid-cols-4"}`}>
          {Array.from({ length: stepCount }, (_, i) => i + 1).map((i) => (
            <li key={i} className="rounded-[1.25rem] border border-border bg-surface p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">{t(s("step"), { n: i })}</p>
              <p className="mt-2 text-sm">{t(k(`steps.s${i}`))}</p>
            </li>
          ))}
        </ol>

        {children}

        <h2 id="where" className="mt-16 scroll-mt-24 font-display text-3xl">{t(s("where"))}</h2>
        {locations.length ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{locations.map((l) => <LocationCard key={l.id} l={l} t={t} locale={locale} />)}</div>
        ) : <div className="mt-6"><EmptyState title={t(s("noLocations"))} /></div>}

        <h2 className="mt-16 font-display text-3xl">{t(s("faq"))}</h2>
        <div className="mt-6 divide-y divide-border rounded-[1.25rem] border border-border bg-surface">
          {[1, 2, 3].map((i) => (
            <details key={i} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">{t(k(`faq.q${i}`))}<span aria-hidden className="text-xl leading-none text-muted transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm text-muted">{t(k(`faq.a${i}`))}</p>
            </details>
          ))}
        </div>

        <div className="mt-16 flex justify-center"><Link href={bookHref} className={buttonVariants({ size: "lg" })}>{t(s("book"))} <ArrowRight className="h-4 w-4" aria-hidden /></Link></div>
      </Container>
    </>
  );
}
