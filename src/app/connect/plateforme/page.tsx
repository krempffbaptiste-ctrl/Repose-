import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { getCurrentUser } from "@/server/auth";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { PageIntro } from "@/components/connect/ui";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.platform.title"), description: t("connect.platform.lead") };
}
export default async function PlatformPage() {
  const { t } = await getI18n();
  const user = await getCurrentUser();
  return (
    <Container>
      <PageIntro title={t("connect.platform.title")} lead={t("connect.platform.lead")}><Link href={user ? "/connect/espace" : "/connect/inscription"} className={buttonVariants({ size: "lg" })}>{user ? t("connect.nav.space") : t("connect.platform.cta")}</Link><Link href="/connect/contact?sujet=demo" className={buttonVariants({ size: "lg", variant: "secondary" })}>{t("connect.cta.demo")}</Link></PageIntro>
      <div className="mt-16 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[1.5rem] border border-border bg-surface p-7 md:p-10">
          <h2 className="font-display text-3xl">{t("connect.platform.available")}</h2>
          <ul className="mt-6 space-y-4 text-lg">{([1, 2, 3, 4, 5, 6] as const).map((n) => <li key={n} className="flex gap-3"><Check className="mt-1 h-5 w-5 shrink-0 text-success" aria-hidden />{t(`connect.platform.a${n}`)}</li>)}</ul>
        </section>
        <section className="rounded-[1.5rem] border border-dashed border-border p-7 md:p-10">
          <h2 className="font-display text-3xl">{t("connect.platform.soon")}</h2>
          <ul className="mt-6 space-y-4 text-muted">{([1, 2, 3, 4] as const).map((n) => <li key={n} className="flex gap-3"><Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />{t(`connect.platform.d${n}`)}</li>)}</ul>
        </section>
      </div>
      <section className="mt-16 max-w-3xl"><h2 className="font-display text-3xl">{t("connect.platform.privacyTitle")}</h2><p className="mt-4 text-lg text-muted">{t("connect.platform.privacyText")}</p></section>
    </Container>
  );
}
