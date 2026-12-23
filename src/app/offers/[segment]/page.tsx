import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { membershipPlans } from "@/server/catalog";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMoney, tr } from "@/lib/utils";

const SEGMENTS = {
  travelers: { plan: "premium", ambience: "ambience-sleep", dark: true, book: "/book?universe=sleep" },
  athletes: { plan: "sport", ambience: "ambience-sport", dark: true, book: "/book?universe=sport" },
  students: { plan: "student", ambience: "ambience-work", dark: false, book: "/book?universe=work" },
  companies: { plan: "business", ambience: "ambience-wellness", dark: false, book: "/book?universe=work" },
} as const;
type Segment = keyof typeof SEGMENTS;
const isSegment = (s: string): s is Segment => s in SEGMENTS;

export function generateStaticParams() {
  return Object.keys(SEGMENTS).map((segment) => ({ segment }));
}

export async function generateMetadata({ params }: { params: Promise<{ segment: string }> }): Promise<Metadata> {
  const { segment } = await params;
  if (!isSegment(segment)) return {};
  const { t } = await getI18n();
  return { title: t(`universes.offers.${segment}.title`), description: t(`universes.offers.${segment}.lead`), alternates: { canonical: `/offers/${segment}` } };
}

export default async function OfferPage({ params }: { params: Promise<{ segment: string }> }) {
  const { segment } = await params;
  if (!isSegment(segment)) notFound();
  const cfg = SEGMENTS[segment];
  const { t, locale } = await getI18n();
  const plan = (await membershipPlans()).find((p) => p.key === cfg.plan);
  const k = (x: string) => `universes.offers.${segment}.${x}`;
  return (
    <>
      <section className={`${cfg.ambience} ${cfg.dark ? "text-paper" : "text-ink"}`}>
        <Container className="py-20 md:py-28">
          <h1 className="max-w-3xl font-display text-4xl md:text-6xl">{t(k("title"))}</h1>
          <p className="mt-5 max-w-2xl text-lg opacity-90">{t(k("lead"))}</p>
          <Link href={segment === "companies" ? "/business" : cfg.book} className={cn(buttonVariants({ size: "lg" }), "mt-8", cfg.dark ? "bg-paper text-ink" : "bg-night text-paper")}>
            {segment === "companies" ? t("universes.offers.seeBusiness") : t("universes.offers.book")} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Container>
      </section>
      <Container className="grid gap-10 py-14 md:grid-cols-[1.3fr_1fr] md:py-20">
        <ul className="space-y-4">
          {[1, 2, 3, 4].map((i) => <li key={i} className="flex gap-3 text-lg"><Check className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden />{t(k(`b${i}`))}</li>)}
        </ul>
        {plan && (
          <div className="rounded-[1.5rem] border border-border bg-surface p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{t("universes.offers.planTitle")}</p>
            <h2 className="mt-2 font-display text-3xl">{tr(plan.name, locale)}</h2>
            <p className="mt-2 font-display text-2xl">{plan.price_cents === 0 ? t("common.labels.free") : <>{formatMoney(plan.price_cents, plan.currency, locale)}<span className="text-sm text-muted">{t("common.labels.perMonth")}</span></>}</p>
            <ul className="mt-4 space-y-1.5 text-sm">{(plan.benefits[locale] ?? plan.benefits.en ?? []).map((b) => <li key={b}>· {b}</li>)}</ul>
            {plan.is_hypothesis && <p className="mt-4 text-xs text-muted">{t("common.labels.hypothesis")}</p>}
            <Link href={segment === "companies" ? "/business" : `/pass#plan-${plan.key}`} className={cn(buttonVariants({ variant: "secondary" }), "mt-6")}>{segment === "companies" ? t("universes.offers.seeBusiness") : t("universes.offers.seePlans")}</Link>
          </div>
        )}
      </Container>
    </>
  );
}
