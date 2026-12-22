import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro } from "@/components/connect/ui";

const IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.faq.title"), description: t("connect.faq.lead") };
}
export default async function ConnectFaqPage() {
  const { t } = await getI18n();
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: IDS.map((i) => ({ "@type": "Question", name: t(`connect.faq.q${i}`), acceptedAnswer: { "@type": "Answer", text: t(`connect.faq.a${i}`) } })) };
  return (
    <Container className="max-w-3xl">
      <PageIntro title={t("connect.faq.title")} lead={t("connect.faq.lead")} />
      <div className="mt-12 divide-y divide-border border-y border-border">
        {IDS.map((i) => (
          <details key={i} className="group py-5" open={i === 1}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">{t(`connect.faq.q${i}`)}<span aria-hidden className="text-2xl leading-none text-accent transition group-open:rotate-45">+</span></summary>
            <p className="mt-3 text-muted">{t(`connect.faq.a${i}`)}</p>
          </details>
        ))}
      </div>
      <Link href="/connect/contact" className={buttonVariants({ className: "mt-10" })}>{t("connect.cta.contact")}</Link>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </Container>
  );
}
