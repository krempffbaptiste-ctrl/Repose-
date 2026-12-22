import Image from "next/image";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { ProductCard, TextLink } from "@/components/connect/ui";
import { listProducts } from "@/server/connect/catalog";
import { SOLUTIONS } from "@/lib/connect-nav";

export default async function ConnectHome() {
  const { t, locale } = await getI18n();
  const products = await listProducts();
  return (
    <>
      <section className="bg-night text-ivory">
        <Container className="grid gap-8 pb-12 pt-14 md:pb-16 md:pt-20 lg:grid-cols-[1.35fr_1fr] lg:items-end">
          <h1 className="font-display text-[2.6rem] leading-[1.04] text-balance sm:text-6xl lg:text-7xl">{t("connect.home.title")}</h1>
          <div>
            <p className="max-w-md text-lg text-ivory/80">{t("connect.home.lead")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/connect/configurateur" className={buttonVariants({ size: "lg", className: "bg-sky text-ink" })}>{t("connect.cta.order")}</Link>
              <Link href="/connect/devis" className={buttonVariants({ size: "lg", variant: "secondary", className: "border-ivory/35 bg-transparent text-ivory hover:bg-ivory/10" })}>{t("connect.cta.quote")}</Link>
            </div>
            <p className="mt-4 text-sm text-ivory/70">{t("connect.price.indicative")}</p>
          </div>
        </Container>
        <figure className="mx-auto max-w-[1800px]">
          <Image src="/connect/range.webp" alt={t("connect.home.rangeTitle")} width={2400} height={1200} priority sizes="100vw" className="h-auto min-h-[300px] w-full object-cover" />
        </figure>
      </section>
      <Container><p className="pt-3 text-xs text-muted">{t("connect.render")}</p></Container>

      <Container className="pt-20 md:pt-28">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl"><h2 className="font-display text-3xl text-balance md:text-5xl">{t("connect.home.rangeTitle")}</h2><p className="mt-4 text-lg text-muted">{t("connect.home.rangeText")}</p></div>
          <Link href="/connect/comparer" className={buttonVariants({ variant: "secondary" })}>{t("connect.cta.compare")}</Link>
        </div>
        <ul className="mt-12 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">{products.map((p) => <li key={p.id}><ProductCard product={p} t={t} locale={locale} /></li>)}</ul>
      </Container>

      <Container className="pt-24 md:pt-32">
        <h2 className="font-display text-3xl md:text-5xl">{t("connect.home.stepsTitle")}</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {([1, 2, 3, 4] as const).map((n) => (
            <li key={n} className="border-t-2 border-sky pt-5">
              <span className="font-display text-2xl text-accent" aria-hidden>{n}</span>
              <h3 className="mt-2 text-lg font-semibold">{t(`connect.home.s${n}t`)}</h3>
              <p className="mt-1.5 text-muted">{t(`connect.home.s${n}b`)}</p>
            </li>
          ))}
        </ol>
      </Container>

      <section className="mt-24 bg-accent-soft py-20 md:mt-32 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <h2 className="font-display text-3xl text-balance md:text-5xl">{t("connect.home.sectorsTitle")}</h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/connect/solutions/entreprises" className={buttonVariants()}>{t("connect.cta.company")}</Link>
              <Link href="/connect/solutions/universites" className={buttonVariants({ variant: "secondary" })}>{t("connect.cta.campus")}</Link>
            </div>
          </div>
          <ul className="divide-y divide-accent/25 border-y border-accent/25">
            {SOLUTIONS.map(([slug, key]) => (
              <li key={key}>
                <Link href={`/connect/solutions/${slug}`} className="group grid gap-1 py-5 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <span className="font-display text-xl group-hover:underline">{t(`connect.solutions.${key}.nav`)}</span>
                  <span className="text-foreground/80">{t(`connect.solutions.${key}.lead`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Container className="grid items-center gap-12 pt-24 md:pt-32 lg:grid-cols-2">
        <Image src="/connect/signature-room.webp" alt={t("connect.render")} width={1800} height={1200} sizes="(min-width: 1024px) 600px, 100vw" className="h-auto w-full min-w-0 rounded-[1.5rem]" />
        <div>
          <h2 className="font-display text-3xl text-balance md:text-5xl">{t("connect.home.platformTitle")}</h2>
          <p className="mt-4 text-lg text-muted">{t("connect.home.platformText")}</p>
          <p className="mt-6"><TextLink href="/connect/plateforme">{t("connect.home.platformCta")}</TextLink></p>
        </div>
      </Container>

      <Container className="pt-24 md:pt-32">
        <div className="grid gap-6 rounded-[1.5rem] border border-border bg-surface p-7 md:grid-cols-[1fr_1.6fr] md:p-12">
          <h2 className="font-display text-3xl">{t("connect.home.honestTitle")}</h2>
          <div><p className="text-lg">{t("connect.home.honestText")}</p><p className="mt-5"><TextLink href="/connect/faq">{t("connect.faq.title")}</TextLink></p></div>
        </div>
      </Container>

      <Container className="pt-24 text-center md:pt-32">
        <h2 className="font-display text-3xl md:text-5xl">{t("connect.home.endTitle")}</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">{t("connect.home.endText")}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/connect/devis" className={buttonVariants({ size: "lg" })}>{t("connect.cta.quote")}</Link>
          <Link href="/connect/contact?sujet=demo" className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.demo")}</Link>
        </div>
      </Container>
    </>
  );
}
