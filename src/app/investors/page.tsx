import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Alert, Card, Container } from "@/components/ui/primitives";
import { ApplicationForm } from "@/components/network/application-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("network.investors.title"), description: t("network.investors.lead") };
}

export default async function InvestorsPage() {
  const { t } = await getI18n();
  return (
    <Container className="py-14">
      <p className="text-xs font-semibold tracking-[0.25em] text-muted">{t("network.investors.eyebrow")}</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">{t("network.investors.title")}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{t("network.investors.lead")}</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="p-6"><h2 className="font-display text-2xl">{t("network.investors.facts")}</h2><p className="mt-3">{t("network.investors.factList")}</p></Card>
        <Card className="p-6"><h2 className="font-display text-2xl">{t("network.investors.hypotheses")}</h2><p className="mt-3">{t("network.investors.hypoList")}</p></Card>
      </div>
      <div className="mt-8"><Alert>{t("network.investors.note")}</Alert></div>
      <Card className="mt-10 p-6"><h2 className="mb-6 font-display text-2xl">{t("network.investors.contact")}</h2><ApplicationForm t={t} kinds={["investor"]} submitLabel={t("network.form.submitInvestor")} /></Card>
    </Container>
  );
}
