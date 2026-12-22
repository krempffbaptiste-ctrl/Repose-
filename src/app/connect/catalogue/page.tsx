import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro, ProductCard } from "@/components/connect/ui";
import { listProducts } from "@/server/connect/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.catalogue.title"), description: t("connect.catalogue.lead") };
}
export default async function CataloguePage() {
  const { t, locale } = await getI18n();
  const products = await listProducts();
  return (
    <Container>
      <PageIntro title={t("connect.catalogue.title")} lead={t("connect.catalogue.lead")}><Link href="/connect/comparer" className={buttonVariants({ variant: "secondary" })}>{t("connect.cta.compare")}</Link></PageIntro>
      {products.length ? <ul className="mt-14 grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">{products.map((p, i) => <li key={p.id}><ProductCard product={p} t={t} locale={locale} priority={i === 0} /></li>)}</ul> : <div className="mt-14"><EmptyState title={t("connect.catalogue.empty")} /></div>}
      <p className="mt-10 text-xs text-muted">{t("connect.render")}</p>
    </Container>
  );
}
