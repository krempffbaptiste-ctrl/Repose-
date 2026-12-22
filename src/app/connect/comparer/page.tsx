import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { CompareTable, PageIntro } from "@/components/connect/ui";
import { listProducts } from "@/server/connect/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.catalogue.compareTitle"), description: t("connect.catalogue.compareLead") };
}
export default async function ComparePage() {
  const { t, locale } = await getI18n();
  return (
    <Container>
      <PageIntro title={t("connect.catalogue.compareTitle")} lead={t("connect.catalogue.compareLead")} />
      <div className="mt-12"><CompareTable products={await listProducts()} t={t} locale={locale} /></div>
      <p className="mt-4 text-sm text-muted">{t("connect.price.indicative")}.</p>
    </Container>
  );
}
