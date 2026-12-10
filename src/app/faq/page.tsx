import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container, PageHeader } from "@/components/ui/primitives";
import { FaqList } from "@/components/faq-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("support.faqPage.title"), description: t("support.faqPage.description") };
}

export default async function FaqPage() {
  const { t } = await getI18n();
  const faqLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ "@type": "Question", name: t(`support.faq.q${i}`), acceptedAnswer: { "@type": "Answer", text: t(`support.faq.a${i}`) } })) };
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader title={t("support.faqPage.title")} description={t("support.faqPage.description")} />
      <FaqList limit={8} />
      <p className="mt-8 text-sm"><Link href="/support" className="underline underline-offset-4">{t("support.page.title")}</Link></p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
    </Container>
  );
}
