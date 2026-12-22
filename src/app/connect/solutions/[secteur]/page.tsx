import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro, ProductCard, TextLink } from "@/components/connect/ui";
import { listProducts } from "@/server/connect/catalog";
import { SOLUTIONS } from "@/lib/connect-nav";

const IMG = { company: "/connect/pro-room.webp", university: "/connect/essential-room.webp", public: "/connect/signature-room.webp", health: "/connect/essential-detail.webp" } as const;
type P = { params: Promise<{ secteur: string }> };
const find = (slug: string) => SOLUTIONS.find(([s]) => s === slug)?.[1];
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const key = find((await params).secteur);
  const { t } = await getI18n();
  return key ? { title: t(`connect.solutions.${key}.nav`), description: t(`connect.solutions.${key}.lead`) } : {};
}
export default async function SolutionPage({ params }: P) {
  const key = find((await params).secteur);
  if (!key) notFound();
  const { t, locale } = await getI18n();
  const products = await listProducts();
  return (
    <Container>
      <PageIntro title={t(`connect.solutions.${key}.title`)} lead={t(`connect.solutions.${key}.lead`)}><Link href={`/connect/devis?secteur=${key}`} className={buttonVariants({ size: "lg" })}>{t(`connect.solutions.${key}.cta`)}</Link><Link href="/connect/contact?sujet=demo" className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.demo")}</Link></PageIntro>
      <div className="mt-14 grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <figure className="min-w-0"><Image src={IMG[key]} alt={t("connect.render")} width={1800} height={1200} priority sizes="(min-width: 1024px) 700px, 100vw" className="aspect-[3/2] w-full min-w-0 rounded-[1.5rem] object-cover" /><figcaption className="mt-3 text-xs text-muted">{t("connect.render")}</figcaption></figure>
        <div className="space-y-8">{([1, 2, 3] as const).map((n) => <section key={n} className="border-l-2 border-sky pl-5"><h2 className="text-xl font-semibold">{t(`connect.solutions.${key}.p${n}t`)}</h2><p className="mt-1.5 text-muted">{t(`connect.solutions.${key}.p${n}b`)}</p></section>)}</div>
      </div>
      <h2 className="mt-24 font-display text-3xl">{t("connect.solutions.models")}</h2>
      <ul className="mt-8 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">{products.map((p) => <li key={p.id}><ProductCard product={p} t={t} locale={locale} /></li>)}</ul>
      <div className="mt-20 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-6"><h2 className="font-semibold">{t("connect.solutions.others")}</h2>{SOLUTIONS.filter(([, k]) => k !== key).map(([slug, k]) => <TextLink key={k} href={`/connect/solutions/${slug}`}>{t(`connect.solutions.${k}.nav`)}</TextLink>)}</div>
    </Container>
  );
}
