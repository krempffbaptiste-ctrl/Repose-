import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro } from "@/components/connect/ui";
import { listShippingRates } from "@/server/connect/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.delivery.title"), description: t("connect.delivery.lead") };
}
export default async function DeliveryPage() {
  const { t } = await getI18n();
  const configured = (await listShippingRates()).length > 0;
  const blocks = [["prepTitle", "prep"], ["installTitle", "install"], ["costTitle", configured ? "costConfigured" : "costNone"], ["timeTitle", "time"]] as const;
  return (
    <Container>
      <PageIntro title={t("connect.delivery.title")} lead={t("connect.delivery.lead")} />
      <ul className="mt-14 grid gap-5 md:grid-cols-3">{(["a", "b", "c"] as const).map((k) => <li key={k} className="rounded-[1.5rem] bg-accent-soft p-7 font-display text-2xl leading-snug">{t(`connect.delivery.${k}`)}</li>)}</ul>
      <div className="mt-20 grid gap-x-14 gap-y-12 md:grid-cols-2">{blocks.map(([a, b]) => <section key={a}><h2 className="font-display text-2xl">{t(`connect.delivery.${a}`)}</h2><p className="mt-3 text-muted">{t(`connect.delivery.${b}`)}</p></section>)}</div>
      <div className="mt-14 flex flex-wrap gap-3"><Link href="/connect/configurateur" className={buttonVariants({ size: "lg" })}>{t("connect.nav.configure")}</Link><Link href="/connect/contact" className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.contact")}</Link></div>
    </Container>
  );
}
