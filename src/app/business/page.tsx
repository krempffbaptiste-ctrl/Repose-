import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, ChartColumn, ReceiptText, ShieldCheck, Wallet } from "lucide-react";
import { getI18n } from "@/i18n/server";
import { membershipPlans } from "@/server/catalog";
import { K_ANONYMITY } from "@/server/corporate";
import { Alert, Badge, Card, Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { ApplicationForm } from "@/components/network/application-form";
import { formatMoney, tr } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("business.title"), description: t("business.lead"), alternates: { canonical: "/business" } };
}

const OFFERS = [
  { key: "allowance", Icon: Wallet },
  { key: "invoicing", Icon: ReceiptText },
  { key: "insights", Icon: ChartColumn },
  { key: "access", Icon: Briefcase },
] as const;

export default async function BusinessPage() {
  const { t, locale } = await getI18n();
  const plan = (await membershipPlans()).find((p) => p.key === "business");
  return (
    <>
      <section className="ambience-sleep text-paper"><Container className="py-20">
        <p className="text-xs font-semibold tracking-[0.25em] opacity-80">{t("business.eyebrow")}</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl md:text-6xl">{t("business.title")}</h1>
        <p className="mt-5 max-w-2xl text-lg opacity-90">{t("business.lead")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#contact" className={buttonVariants({ variant: "accent", size: "lg" })}>{t("business.contact.title")}</a>
          <Link href="/corporate" className={buttonVariants({ variant: "secondary", size: "lg" })}>{t("business.corporate.title")}</Link>
        </div>
      </Container></section>
      <Container className="py-12">
        <Alert tone="warning">{t("business.status")}</Alert>
        <h2 className="mt-12 font-display text-3xl">{t("business.offers.title")}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OFFERS.map(({ key, Icon }) => (
            <Card key={key} className="p-6">
              <Icon className="h-6 w-6 text-accent" aria-hidden />
              <h3 className="mt-4 font-medium">{t(`business.offers.${key}.title`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`business.offers.${key}.text`)}</p>
            </Card>
          ))}
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {plan && (
            <Card className="p-6">
              <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl">{t("business.plan.title")}</h2>{plan.is_hypothesis && <Badge tone="warning">{t("business.plan.hypothesis")}</Badge>}</div>
              <p className="mt-2 text-lg font-medium">{tr(plan.name, locale)}</p>
              <p className="mt-3"><span className="font-display text-4xl">{formatMoney(plan.price_cents, plan.currency, locale)}</span> <span className="text-muted">{t("business.plan.perMonth")}</span></p>
              {plan.monthly_credit_cents > 0 && <p className="mt-2 text-sm">{t("business.plan.credit", { amount: formatMoney(plan.monthly_credit_cents, plan.currency, locale) })} <Badge tone="warning">{t("common.comingSoon")}</Badge></p>}
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm">{(plan.benefits[locale] ?? plan.benefits.en ?? []).map((b) => <li key={b}>{b}</li>)}</ul>
            </Card>
          )}
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-display text-2xl"><ShieldCheck className="h-6 w-6 text-accent" aria-hidden />{t("business.privacy.title")}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
              <li>{t("business.privacy.p1")}</li>
              <li>{t("business.privacy.p2", { k: K_ANONYMITY })}</li>
              <li>{t("business.privacy.p3")}</li>
              <li>{t("business.privacy.p4")}</li>
            </ul>
          </Card>
        </div>
        <Card className="mt-12 p-6" id="contact"><h2 className="mb-6 font-display text-2xl">{t("business.contact.title")}</h2><ApplicationForm t={t} kinds={["corporate"]} submitLabel={t("network.form.submitBusiness")} /></Card>
      </Container>
    </>
  );
}
