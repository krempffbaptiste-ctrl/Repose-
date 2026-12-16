import Link from "next/link";
import { ArrowRight, BedDouble, Briefcase, Flower2, Stethoscope, Dumbbell, ShowerHead, UtensilsCrossed, Luggage, Sparkles, MapPin, Search } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { Container, Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/motion";
import { MapLoader } from "@/components/map/map-loader";
import { listLocations, membershipPlans, networkStats, tierStartingPrices } from "@/server/catalog";
import { UNIVERSES } from "@/lib/universes";
import { formatMoney, tr } from "@/lib/utils";
import { SimulationBadge } from "@/components/simulation-badge";
import { FaqList } from "@/components/faq-list";

const ICONS = { sleep: BedDouble, work: Briefcase, wellness: Flower2, health: Stethoscope, sport: Dumbbell, access: ShowerHead, food: UtensilsCrossed, bag: Luggage };

export default async function HomePage() {
  const { t, locale } = await getI18n();
  const [locations, stats, plans, essentielPrices] = await Promise.all([listLocations(), networkStats(), membershipPlans(), tierStartingPrices("essentiel")]);
  const essCabin = essentielPrices["sleep.cabin"], essShower = essentielPrices["access.shower"];
  const points = locations.map((l) => ({ slug: l.slug, name: l.name, lat: l.lat, lng: l.lng, status: l.status, statusLabel: t(`common.locationStatus.${l.status}`), city: l.city, isDemo: l.is_demo }));
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden ambience-sleep text-ivory">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(60%_50%_at_80%_20%,rgba(216,203,184,.35),transparent_70%)]" />
        <Container className="relative pb-20 pt-16 md:pb-28 md:pt-24">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sand">{t("home.hero.eyebrow")}</p>
            <h1 className="mt-5 max-w-3xl font-display text-4xl leading-[1.05] sm:text-5xl md:text-7xl">{t("home.hero.title")}</h1>
            <p className="mt-6 max-w-2xl text-lg text-ivory/80">{t("home.hero.subtitle")}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <form action="/book" method="get" role="search" className="mt-10 grid gap-2 rounded-[1.5rem] bg-ivory p-2 text-ink shadow-2xl sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_.8fr_1.1fr_auto]">
              <label className="flex flex-col rounded-2xl px-4 py-2.5 hover:bg-mineral/50">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B5B5B]">{t("home.hero.where")}</span>
                <input name="q" placeholder={t("home.hero.wherePlaceholder")} className="bg-transparent text-[15px] placeholder:text-[#6b6b6b] focus:outline-none" />
              </label>
              <label className="flex flex-col rounded-2xl px-4 py-2.5 hover:bg-mineral/50">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B5B5B]">{t("home.hero.when")}</span>
                <input type="date" name="date" defaultValue={today} min={today} className="bg-transparent text-[15px] focus:outline-none" />
              </label>
              <label className="flex flex-col rounded-2xl px-4 py-2.5 hover:bg-mineral/50">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B5B5B]">{t("home.hero.at")}</span>
                <input type="time" name="time" step={900} className="bg-transparent text-[15px] focus:outline-none" />
              </label>
              <label className="flex flex-col rounded-2xl px-4 py-2.5 hover:bg-mineral/50">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5B5B5B]">{t("home.hero.what")}</span>
                <select name="universe" className="bg-transparent text-[15px] focus:outline-none">
                  <option value="">{t("home.hero.anyService")}</option>
                  {UNIVERSES.map((u) => <option key={u.key} value={u.key}>{t(`common.universes.${u.key}`)}</option>)}
                </select>
              </label>
              <button type="submit" className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-night px-7 font-medium text-ivory hover:opacity-90 sm:col-span-2 lg:col-span-1">
                <Search className="h-4.5 w-4.5" aria-hidden /> {t("common.actions.bookNow")}
              </button>
            </form>
            <p className="mt-4 text-sm text-ivory/70">{t("home.hero.demoNote")}</p>
          </Reveal>
        </Container>
      </section>

      {/* UNIVERSES */}
      <section className="py-20 md:py-28">
        <Container>
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{t("home.universes.eyebrow")}</p>
            <h2 className="mt-3 max-w-2xl font-display text-3xl md:text-5xl">{t("home.universes.title")}</h2>
          </Reveal>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {UNIVERSES.map((u, i) => {
              const Icon = ICONS[u.key];
              const darkBg = ["sleep", "sport", "bag"].includes(u.key);
              return (
                <li key={u.key}>
                  <Reveal delay={i * 0.04}>
                    <Link href={u.href} className={`group relative flex h-64 flex-col justify-end overflow-hidden rounded-[1.5rem] p-6 ambience-${u.key} ${darkBg ? "text-ivory" : "text-ink"} transition hover:-translate-y-1 hover:shadow-xl`}>
                      <Icon className="absolute right-6 top-6 h-7 w-7 opacity-80" aria-hidden />
                      <span className="text-xs font-semibold tracking-[0.18em]">{t(`common.universes.${u.key}`)}</span>
                      <span className="mt-2 font-display text-2xl leading-tight">{t(`common.universeTagline.${u.key}`)}</span>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium opacity-90">{t("home.universes.cta")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden /></span>
                    </Link>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      {/* AVAILABILITY + MAP */}
      <section className="bg-surface-2/70 py-20 md:py-28">
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{t("home.availability.eyebrow")}</p>
            <h2 className="mt-3 font-display text-3xl md:text-4xl">{t("home.availability.title")}</h2>
            <p className="mt-3 text-muted">{t("home.availability.text")}</p>
            <dl className="mt-8 grid grid-cols-3 gap-3">
              {[[stats.cabins_free, t("home.availability.cabinsFree")], [stats.locations, t("home.availability.locations")], [stats.sessions_today, t("home.availability.sessions")]].map(([n, l]) => (
                <div key={String(l)} className="rounded-2xl border border-border bg-surface p-4">
                  <dt className="text-xs text-muted">{l}</dt>
                  <dd className="mt-1 font-display text-3xl">{n}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4"><SimulationBadge label={t("home.availability.demo")} /></div>
            <Link href="/explore" className={buttonVariants({ variant: "secondary", className: "mt-8" })}><MapPin className="h-4 w-4" aria-hidden /> {t("home.map.cta")}</Link>
          </Reveal>
          <Reveal delay={0.1}>
            <MapLoader points={points} ariaLabel={t("home.map.title")} />
          </Reveal>
        </Container>
      </section>

      {/* ESSENTIEL — the simple, low-cost range */}
      <section className="py-4">
        <Container>
          <Reveal>
            <div className="grid items-center gap-8 rounded-[2rem] ambience-essentiel p-8 text-ink md:grid-cols-[1.3fr_1fr] md:p-14">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#3F4F3F]">{t("home.essentiel.eyebrow")}</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">{t("home.essentiel.title")}</h2>
                <p className="mt-4 max-w-lg text-ink/80">{t("home.essentiel.text")}</p>
                <Link href="/essentiel" className={buttonVariants({ className: "mt-8 bg-night text-ivory" })}>{t("home.essentiel.cta")} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              {(essCabin || essShower) && (
                <ul className="space-y-3">
                  {essCabin && <li className="rounded-2xl bg-ivory/85 p-5 text-2xl font-bold">{t("home.essentiel.from", { price: formatMoney(essCabin.cents, "EUR", locale) })}</li>}
                  {essShower && <li className="rounded-2xl bg-ivory/85 p-5 text-2xl font-bold">{t("home.essentiel.shower", { price: formatMoney(essShower.cents, "EUR", locale) })}</li>}
                  <li className="px-1 text-xs text-ink/70">{t("common.labels.hypothesis")}</li>
                </ul>
              )}
            </div>
          </Reveal>
        </Container>
      </section>

      {/* PASS */}
      <section className="py-20 md:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{t("home.pass.eyebrow")}</p>
              <h2 className="mt-3 max-w-xl font-display text-3xl md:text-5xl">{t("home.pass.title")}</h2>
              <p className="mt-3 max-w-xl text-muted">{t("home.pass.text")}</p>
            </Reveal>
            <Link href="/pass" className={buttonVariants({ variant: "secondary" })}>{t("home.pass.cta")} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {plans.filter((p) => p.audience === "general" || p.key === "business").map((p) => (
              <li key={p.key} className={`rounded-[1.25rem] border p-5 ${p.key === "premium" ? "border-night bg-night text-ivory" : "border-border bg-surface"}`}>
                <p className="text-xs font-semibold tracking-[0.18em]">{tr(p.name, locale)}</p>
                <p className="mt-3 font-display text-3xl">{p.price_cents === 0 ? t("common.labels.free") : formatMoney(p.price_cents, p.currency, locale)}</p>
                {p.price_cents > 0 && <p className="text-xs opacity-70">{t("common.labels.perMonth")}</p>}
                <ul className="mt-4 space-y-1.5 text-sm opacity-90">{(p.benefits[locale] ?? p.benefits.en ?? []).slice(0, 3).map((b) => <li key={b}>· {b}</li>)}</ul>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">{t("common.labels.hypothesis")}</p>
        </Container>
      </section>

      {/* AI */}
      <section className="py-4">
        <Container>
          <Reveal>
            <div className="grid gap-8 overflow-hidden rounded-[2rem] ambience-wellness p-8 text-ink md:grid-cols-[1.2fr_1fr] md:p-14">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]"><Sparkles className="h-4 w-4" aria-hidden /> {t("home.ai.eyebrow")}</p>
                <h2 className="mt-3 font-display text-3xl md:text-5xl">{t("home.ai.title")}</h2>
                <p className="mt-4 max-w-lg">{t("home.ai.text")}</p>
                <Link href="/ai" className={buttonVariants({ className: "mt-8 bg-night text-ivory" })}>{t("home.ai.cta")} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              <blockquote className="self-center rounded-[1.5rem] bg-ivory/85 p-6 font-display text-xl leading-snug shadow-lg md:text-2xl">{t("home.ai.example")}</blockquote>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* SEGMENTS */}
      <section className="py-20 md:py-28">
        <Container>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{t("home.segments.eyebrow")}</p>
          <h2 className="mt-3 font-display text-3xl md:text-5xl">{t("home.segments.title")}</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {([["travelers", "/offers/travelers"], ["business", "/business"], ["athletes", "/offers/athletes"], ["students", "/offers/students"]] as const).map(([k, href]) => (
              <li key={k} className="flex flex-col rounded-[1.25rem] border border-border bg-surface p-6">
                <h3 className="font-display text-2xl">{t(`home.segments.${k}.title`)}</h3>
                <p className="mt-2 flex-1 text-sm text-muted">{t(`home.segments.${k}.text`)}</p>
                <Link href={href} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold">{t(`home.segments.${k}.cta`)} <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* HEALTH */}
      <section className="py-4">
        <Container>
          <div className="grid items-center gap-8 rounded-[2rem] ambience-health p-8 text-ink md:grid-cols-2 md:p-14">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em]">{t("home.health.eyebrow")}</p>
              <h2 className="mt-3 font-display text-3xl md:text-4xl">{t("home.health.title")}</h2>
            </div>
            <div>
              <p>{t("home.health.text")}</p>
              <Link href="/health" className={buttonVariants({ className: "mt-6 bg-night text-ivory" })}>{t("home.health.cta")}</Link>
            </div>
          </div>
        </Container>
      </section>

      {/* NETWORK */}
      <section className="py-20 md:py-28">
        <Container>
          <h2 className="font-display text-3xl md:text-4xl">{t("home.network.title")}</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {([["/investors", "investors"], ["/franchise", "franchise"], ["/partners", "partners"]] as const).map(([href, k]) => (
              <li key={k}>
                <Link href={href} className="block rounded-[1.25rem] border border-border bg-surface p-6 transition hover:border-foreground/30">
                  <span className="font-display text-2xl">{t(`home.network.${k}`)}</span>
                  <span className="mt-2 block text-sm text-muted">{t(`home.network.${k}Text`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* FAQ */}
      <section className="pb-8">
        <Container className="max-w-3xl">
          <h2 className="font-display text-3xl">{t("home.faq.title")}</h2>
          <div className="mt-6"><FaqList limit={5} /></div>
          <Link href="/faq" className={buttonVariants({ variant: "secondary", className: "mt-6" })}>{t("home.faq.cta")}</Link>
          <div className="mt-6 flex flex-wrap gap-2"><Badge tone="sand">{t("common.simulation.demo")}</Badge></div>
        </Container>
      </section>
    </>
  );
}
