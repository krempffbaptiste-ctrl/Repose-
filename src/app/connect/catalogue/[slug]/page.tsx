import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, CircleDashed } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { Alert, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { Gallery } from "@/components/connect/gallery";
import { PriceBlock, ProductCard, StageBadge, TextLink } from "@/components/connect/ui";
import { listOptions, listProducts } from "@/server/connect/catalog";
import { configHref } from "@/lib/connect-nav";
import { formatMoney, tr } from "@/lib/utils";

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await getI18n();
  const { slug } = await params;
  const product = (await listProducts()).find((x) => x.slug === slug);
  return product ? { title: product.name, description: tr(product.description, locale), openGraph: { images: product.images[0] ? [product.images[0].src] : [] } } : {};
}

export default async function ProductPage({ params }: P) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const [products, options] = await Promise.all([listProducts(), listOptions()]);
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const opts = options.filter((o) => p.option_keys.includes(o.key));
  return (
    <Container className="pt-8 md:pt-12">
      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <Gallery images={p.images.map((i) => ({ src: i.src, alt: tr(i.alt, locale) }))} viewLabels={p.images.map((_, n) => t("connect.product.view", { n: n + 1 }))} note={t("connect.render")} />
        <div>
          <StageBadge status={p.status} t={t} />
          <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl">{p.name}</h1>
          <p className="mt-3 text-xl text-muted">{tr(p.tagline, locale)}</p>
          <p className="mt-5">{tr(p.description, locale)}</p>
          <div className="mt-7 border-y border-border py-6"><PriceBlock product={p} t={t} locale={locale} large /></div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={configHref(p.slug)} className={buttonVariants({ size: "lg" })}>{t("connect.cta.configure")}</Link>
            <Link href={`/connect/devis?modele=${p.slug}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.quote")}</Link>
          </div>
          <div className="mt-6"><Alert>{t(`connect.statusNote.${p.status}`)}</Alert></div>
        </div>
      </div>

      <div className="mt-20 grid gap-14 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-3xl">{t("connect.product.features")}</h2>
          <ul className="mt-6 divide-y divide-border border-y border-border">
            {p.features.map((f) => (
              <li key={f.fr} className="flex items-center gap-3 py-3.5">
                {f.state === "confirmed" ? <Check className="h-5 w-5 shrink-0 text-success" aria-hidden /> : <CircleDashed className="h-5 w-5 shrink-0 text-accent" aria-hidden />}
                <span className="flex-1">{tr(f, locale)}</span><span className="text-sm text-muted">{t(`connect.featureState.${f.state}`)}</span>
              </li>
            ))}
          </ul>
        </section>
        <div className="space-y-12">
          {opts.length > 0 && <section>
            <h2 className="font-display text-3xl">{t("connect.product.options")}</h2>
            <p className="mt-2 text-muted">{t("connect.product.optionsText")}</p>
            <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2">{opts.map((o) => <div key={o.id}><dt className="font-medium">{tr(o.name, locale)}{o.purchase_price_cents !== null && <span className="font-normal text-muted"> · {formatMoney(o.purchase_price_cents, p.currency, locale)} {t("connect.price.excl")}</span>}</dt><dd className="text-sm text-muted">{tr(o.description, locale)}</dd></div>)}</dl>
          </section>}
          <section><h2 className="font-display text-3xl">{t("connect.product.delivery")}</h2><p className="mt-3 text-muted">{t("connect.product.deliveryText")}</p><p className="mt-4"><TextLink href="/connect/livraison">{t("connect.delivery.title")}</TextLink></p></section>
        </div>
      </div>

      <section className="mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="font-display text-3xl">{t("connect.product.others")}</h2><Link href="/connect/comparer" className={buttonVariants({ variant: "secondary" })}>{t("connect.cta.compare")}</Link></div>
        <ul className="mt-8 grid gap-x-6 gap-y-14 md:grid-cols-2">{products.filter((x) => x.id !== p.id).slice(0, 2).map((x) => <li key={x.id}><ProductCard product={x} t={t} locale={locale} /></li>)}</ul>
      </section>
    </Container>
  );
}
