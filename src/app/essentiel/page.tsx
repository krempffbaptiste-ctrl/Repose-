import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BedDouble, ShowerHead, Laptop, Luggage, Coffee, Check, Minus, ParkingSquare, TrainFront, Truck, Store } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { listLocations, membershipPlans, tierStartingPrices } from "@/server/catalog";
import { Container, Badge, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { LocationCard } from "@/components/locations/location-card";
import { SimulationBadge } from "@/components/simulation-badge";
import { cn, formatMoney } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("essentiel.meta.title"), description: t("essentiel.meta.description"), alternates: { canonical: "/essentiel" } };
}

/** The five Essentiel spaces and the service whose lowest price is shown as "from". */
const SPACES = [
  { key: "sleep", icon: BedDouble, service: "sleep.cabin", href: "/book?tier=essentiel&universe=sleep" },
  { key: "wash", icon: ShowerHead, service: "access.shower", href: "/book?tier=essentiel&universe=access" },
  { key: "work", icon: Laptop, service: "work.desk", href: "/book?tier=essentiel&universe=work" },
  { key: "store", icon: Luggage, service: "bag.locker", href: "/book?tier=essentiel&universe=bag" },
  { key: "eat", icon: Coffee, service: "food.order", href: "/food" },
] as const;
const COMPARE = [["sleep.cabin", "sleep"], ["access.shower", "shower"], ["work.desk", "desk"], ["bag.locker", "locker"], ["food.order", "food"]] as const;
const PLACES = [["parking", ParkingSquare], ["station", TrainFront], ["road", Truck], ["retail", Store]] as const;

export default async function EssentielPage() {
  const { t, locale } = await getI18n();
  const [essentiel, signature, sites, plans] = await Promise.all([
    tierStartingPrices("essentiel"), tierStartingPrices("signature"), listLocations({ tier: "essentiel" }), membershipPlans(),
  ]);
  const plan = plans.find((p) => p.key === "essentiel");
  // the snack corner is ordered per site: open the menu of the first bookable Essentiel site that has one
  const foodSite = sites.find((l) => l.status !== "preparing" && l.services.includes("food.order"));
  const hrefFor = (key: string, href: string) => (key === "eat" && foodSite ? `/food?location=${foodSite.slug}` : href);
  const price = (p: { cents: number; unit: string } | undefined, short = false) => {
    if (!p) return short ? t("essentiel.compare.none") : t("essentiel.spaces.soon");
    if (p.cents === 0) return t("essentiel.spaces.free");
    const money = formatMoney(p.cents, "EUR", locale);
    if (p.unit === "per_hour") return t("essentiel.spaces.perHour", { price: money });
    return short ? money : t("essentiel.spaces.from", { price: money });
  };

  return (
    <>
      {/* HERO — flat and plain on purpose */}
      <section className="ambience-essentiel text-ink">
        <Container className="py-16 md:py-24">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#3F4F3F]">{t("essentiel.hero.eyebrow")}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">{t("essentiel.hero.title")}</h1>
          <p className="mt-5 max-w-2xl text-lg text-ink/80">{t("essentiel.hero.lead")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/explore?tier=essentiel" className={buttonVariants({ size: "lg", className: "bg-night text-ivory" })}>{t("essentiel.hero.ctaFind")} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <a href="#prix" className={buttonVariants({ size: "lg", variant: "secondary", className: "border-ink/20 bg-transparent text-ink hover:bg-ink/5" })}>{t("essentiel.hero.ctaPrices")}</a>
          </div>
          <p className="mt-5 text-sm text-ink/70">{t("essentiel.hero.demoNote")}</p>
        </Container>
      </section>

      {/* THE 5 SPACES with prices read from the database */}
      <section id="prix" className="scroll-mt-20 py-16 md:py-20">
        <Container>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">{t("essentiel.spaces.eyebrow")}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{t("essentiel.spaces.title")}</h2>
          <p className="mt-3 max-w-2xl text-muted">{t("essentiel.spaces.text")}</p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {SPACES.map(({ key, icon: Icon, service, href }) => (
              <li key={key}>
                <Link href={hrefFor(key, href)} className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-foreground/30">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon className="h-5 w-5" aria-hidden /></span>
                  <h3 className="mt-4 text-lg font-semibold">{t(`essentiel.spaces.${key}.title`)}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted">{t(`essentiel.spaces.${key}.text`)}</p>
                  <p className="mt-4 text-xl font-bold">{price(essentiel[service])}</p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span>{t("common.labels.hypothesis")}</span>
            <SimulationBadge label={t("common.simulation.demo")} />
          </div>
        </Container>
      </section>

      {/* KEEP / DROP — honest about what changes */}
      <section className="bg-surface-2/70 py-16 md:py-20">
        <Container>
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t("essentiel.promise.title")}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h3 className="font-semibold">{t("essentiel.promise.keepTitle")}</h3>
              <ul className="mt-4 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => <li key={i} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />{t(`essentiel.promise.keep${i}`)}</li>)}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <h3 className="font-semibold">{t("essentiel.promise.dropTitle")}</h3>
              <ul className="mt-4 space-y-3 text-muted">
                {[1, 2, 3, 4, 5].map((i) => <li key={i} className="flex gap-3"><Minus className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />{t(`essentiel.promise.drop${i}`)}</li>)}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      {/* COMPARE starting prices, both read from price_rules */}
      <section className="py-16 md:py-20">
        <Container className="max-w-4xl">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t("essentiel.compare.title")}</h2>
          <p className="mt-3 text-muted">{t("essentiel.compare.text")}</p>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className="p-4 font-medium text-muted">{t("essentiel.compare.service")}</th>
                  <th scope="col" className="p-4">{t("essentiel.compare.signature")}</th>
                  <th scope="col" className="bg-accent-soft/60 p-4">{t("essentiel.compare.essentiel")}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([svc, row]) => (
                  <tr key={svc} className="border-b border-border last:border-0">
                    <th scope="row" className="p-4 text-left font-normal">{t(`essentiel.compare.rows.${row}`)}</th>
                    <td className="p-4 text-muted">{price(signature[svc], true)}</td>
                    <td className="bg-accent-soft/60 p-4 font-semibold">{price(essentiel[svc], true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">{t("essentiel.compare.hypothesis")}</p>
        </Container>
      </section>

      {/* WHERE IT FITS */}
      <section className="ambience-essentiel py-16 text-ink md:py-20">
        <Container>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3F4F3F]">{t("essentiel.where.eyebrow")}</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">{t("essentiel.where.title")}</h2>
          <p className="mt-3 max-w-2xl text-ink/80">{t("essentiel.where.text")}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLACES.map(([k, Icon]) => (
              <li key={k} className="rounded-2xl bg-ivory/80 p-5">
                <Icon className="h-6 w-6" aria-hidden />
                <h3 className="mt-3 font-semibold">{t(`essentiel.where.${k}.title`)}</h3>
                <p className="mt-1 text-sm text-ink/75">{t(`essentiel.where.${k}.text`)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink/70">{t("essentiel.where.note")}</p>
        </Container>
      </section>

      {/* DEMO SITES */}
      <section className="py-16 md:py-20">
        <Container>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t("essentiel.locations.title")}</h2>
              <p className="mt-2 text-muted">{t("essentiel.locations.text")}</p>
            </div>
            <Link href="/explore?tier=essentiel" className={buttonVariants({ variant: "secondary" })}>{t("essentiel.locations.seeAll")} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          {sites.length ? (
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sites.map((l) => <li key={l.id}><LocationCard l={l} t={t} locale={locale} /></li>)}</ul>
          ) : <div className="mt-8"><EmptyState title={t("essentiel.locations.empty")} /></div>}
        </Container>
      </section>

      {/* PLAN + FAQ */}
      <section className="pb-8">
        <Container className="grid gap-8 md:grid-cols-[1fr_1.4fr]">
          {plan ? (
            <div id="plan" className="self-start rounded-2xl border-2 border-night p-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">{t("essentiel.plan.eyebrow")}</p>
              <h2 className="mt-2 text-2xl font-bold">{t("essentiel.plan.title")}</h2>
              <p className="mt-3 text-3xl font-bold">{formatMoney(plan.price_cents, plan.currency, locale)}<span className="text-sm font-normal text-muted">{t("common.labels.perMonth")}</span></p>
              <ul className="mt-4 space-y-2 text-sm">{(plan.benefits[locale] ?? plan.benefits.en ?? []).map((b) => <li key={b} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-success" aria-hidden />{b}</li>)}</ul>
              {plan.is_hypothesis && <p className="mt-4"><Badge tone="warning">{t("common.labels.hypothesis")}</Badge></p>}
              <Link href={`/pass#plan-${plan.key}`} className={cn(buttonVariants({ variant: "secondary" }), "mt-6")}>{t("essentiel.plan.cta")}</Link>
            </div>
          ) : <div />}
          <div>
            <h2 className="text-2xl font-bold">{t("essentiel.faq.title")}</h2>
            <div className="mt-4 divide-y divide-border rounded-2xl border border-border bg-surface">
              {[1, 2, 3, 4].map((i) => (
                <details key={i} className="group p-5">
                  <summary className="cursor-pointer list-none font-medium marker:hidden">{t(`essentiel.faq.q${i}`)}</summary>
                  <p className="mt-2 text-sm text-muted">{t(`essentiel.faq.a${i}`)}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
