import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { TFn } from "@/i18n/translate";
import { Badge } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatMoney, tr } from "@/lib/utils";
import type { ConnectProduct, ProductStatus } from "@/lib/connect";
import { configHref, productHref } from "@/lib/connect-nav";

export function StageBadge({ status, t }: { status: ProductStatus; t: TFn }) {
  return <Badge tone={status === "available" ? "success" : "sage"}>{t(`connect.status.${status}`)}</Badge>;
}

export function PriceBlock({ product: p, t, locale, large }: { product: Pick<ConnectProduct, "purchase_price_cents" | "rental_price_cents" | "currency" | "price_indicative">; t: TFn; locale: string; large?: boolean }) {
  const cell = (label: string, cents: number | null, suffix: string) => (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={cn("mt-0.5 whitespace-nowrap font-display", large ? "text-3xl" : "text-2xl")}>{cents === null ? t("connect.price.onQuote") : <>{formatMoney(cents, p.currency, locale)} <span className="font-sans text-xs font-normal text-muted">{suffix}</span></>}</dd>
    </div>
  );
  return (
    <div>
      <dl className="flex flex-wrap gap-x-8 gap-y-3">{cell(t("connect.price.purchase"), p.purchase_price_cents, t("connect.price.excl"))}{cell(t("connect.price.rental"), p.rental_price_cents, t("connect.price.perMonth"))}</dl>
      {p.price_indicative && <p className="mt-2 text-xs text-muted">{t("connect.price.indicative")}</p>}
    </div>
  );
}

export function ProductCard({ product: p, t, locale, priority }: { product: ConnectProduct; t: TFn; locale: string; priority?: boolean }) {
  const img = p.images[0];
  return (
    <article className="flex h-full flex-col">
      <Link href={productHref(p.slug)} className="group relative block aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-[#E9E8E5]">
        {img && <Image src={img.src} alt={tr(img.alt, locale)} fill sizes="(min-width: 1024px) 400px, 100vw" priority={priority} className="object-cover transition duration-500 group-hover:scale-[1.03]" />}
      </Link>
      <div className="flex flex-1 flex-col pt-5">
        <div><StageBadge status={p.status} t={t} /></div>
        <h3 className="mt-3 font-display text-2xl"><Link href={productHref(p.slug)} className="hover:underline">{p.name}</Link></h3>
        <p className="mb-5 mt-1.5 text-muted">{tr(p.tagline, locale)}</p>
        <div className="mt-auto"><PriceBlock product={p} t={t} locale={locale} /></div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={configHref(p.slug)} aria-label={`${t("connect.nav.configure")} — ${p.name}`} className={buttonVariants({ size: "sm" })}>{t("connect.nav.configure")}</Link>
          <Link href={productHref(p.slug)} aria-label={`${t("connect.cta.details")} — ${p.name}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>{t("connect.cta.details")}</Link>
        </div>
      </div>
    </article>
  );
}

export function CompareTable({ products, t, locale }: { products: ConnectProduct[]; t: TFn; locale: string }) {
  const rows: [string, (p: ConnectProduct) => string][] = [
    [t("connect.catalogue.row.price"), (p) => (p.purchase_price_cents === null ? t("connect.price.onQuote") : `${formatMoney(p.purchase_price_cents, p.currency, locale)} ${t("connect.price.excl")}`)],
    [t("connect.catalogue.row.rent"), (p) => (p.rental_price_cents === null ? t("connect.price.onQuote") : `${formatMoney(p.rental_price_cents, p.currency, locale)} ${t("connect.price.perMonth")}`)],
    [t("connect.catalogue.row.stage"), (p) => t(`connect.status.${p.status}`)],
    ...(["use", "privacy", "light", "audio", "connected", "custom", "support"] as const).map((k) => [t(`connect.catalogue.row.${k}`), (p: ConnectProduct) => tr(p.comparison[k], locale) || "—"] as [string, (p: ConnectProduct) => string]),
  ];
  return (
    <div tabIndex={0} role="region" aria-label={t("connect.catalogue.compareTitle")} className="overflow-x-auto rounded-[1.25rem] border border-border bg-surface">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead><tr className="border-b border-border"><td className="w-44 p-4" />{products.map((p) => <th key={p.id} scope="col" className="p-4 align-bottom font-display text-lg font-medium">{p.name.replace("RIPOSE ", "")}</th>)}</tr></thead>
        <tbody>
          {rows.map(([label, f]) => <tr key={label} className="border-b border-border"><th scope="row" className="p-4 align-top font-medium text-muted">{label}</th>{products.map((p) => <td key={p.id} className="p-4 align-top">{f(p)}</td>)}</tr>)}
          <tr><td className="p-4" />{products.map((p) => <td key={p.id} className="p-4"><Link href={configHref(p.slug)} aria-label={`${t("connect.nav.configure")} — ${p.name}`} className={buttonVariants({ size: "sm" })}>{t("connect.nav.configure")}</Link></td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}

export function PageIntro({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-3xl pt-12 md:pt-20">
      <h1 className="font-display text-4xl leading-[1.08] text-balance md:text-6xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">{lead}</p>
      {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="group inline-flex items-center gap-1.5 font-medium text-accent hover:underline underline-offset-4">{children}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden /></Link>;
}
