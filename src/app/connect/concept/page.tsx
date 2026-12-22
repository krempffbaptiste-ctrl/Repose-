import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro } from "@/components/connect/ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.nav.concept"), description: t("connect.concept.lead") };
}
export default async function ConceptPage() {
  const { t } = await getI18n();
  return (
    <>
      <Container><PageIntro title={t("connect.concept.title")} lead={t("connect.concept.lead")} /></Container>
      <Container className="mt-12"><Image src="/connect/signature-detail.webp" alt={t("connect.render")} width={1500} height={1125} priority sizes="(min-width: 1280px) 1216px, 100vw" className="max-h-[560px] w-full rounded-[1.5rem] object-cover" /><p className="mt-3 text-xs text-muted">{t("connect.render")}</p></Container>
      <Container className="mt-16 grid gap-x-14 gap-y-12 sm:grid-cols-2">
        {([1, 2, 3, 4] as const).map((n) => <section key={n}><h2 className="font-display text-3xl">{t(`connect.concept.b${n}t`)}</h2><p className="mt-3 text-lg text-muted">{t(`connect.concept.b${n}b`)}</p></section>)}
      </Container>
      <Container className="mt-20 grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.5rem] bg-accent-soft p-8"><h2 className="font-display text-2xl">{t("connect.concept.limitsTitle")}</h2><p className="mt-3">{t("connect.concept.limits")}</p></section>
        <section className="rounded-[1.5rem] bg-night p-8 text-ivory"><h2 className="font-display text-2xl">{t("connect.concept.safetyTitle")}</h2><p className="mt-3 text-ivory/85">{t("connect.concept.safety")}</p></section>
      </Container>
      <Container className="mt-14 flex flex-wrap gap-3"><Link href="/connect/catalogue" className={buttonVariants({ size: "lg" })}>{t("connect.nav.catalogue")}</Link><Link href="/connect/contact?sujet=demo" className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.demo")}</Link></Container>
    </>
  );
}
