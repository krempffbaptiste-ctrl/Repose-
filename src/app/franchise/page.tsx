import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Alert, Card, Container } from "@/components/ui/primitives";
import { ApplicationForm } from "@/components/network/application-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("network.franchise.title"), description: t("network.franchise.lead") };
}

export default async function FranchisePage() {
  const { t } = await getI18n();
  return (
    <>
      <section className="ambience-sleep text-paper"><Container className="py-20">
        <p className="text-xs font-semibold tracking-[0.25em] opacity-80">{t("network.franchise.eyebrow")}</p>
        <h1 className="mt-3 max-w-3xl font-display text-4xl md:text-6xl">{t("network.franchise.title")}</h1>
        <p className="mt-5 max-w-2xl text-lg opacity-90">{t("network.franchise.lead")}</p>
      </Container></section>
      <Container className="py-12">
        <Alert tone="warning">{t("network.franchise.status")}</Alert>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card className="p-6"><h2 className="font-display text-2xl">{t("network.franchise.steps.title")}</h2>
            <ol className="mt-4 space-y-3">{["s1", "s2", "s3", "s4", "s5"].map((s, i) => <li key={s} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold">{i + 1}</span><span>{t(`network.franchise.steps.${s}`)}</span></li>)}</ol></Card>
          <Card className="p-6"><h2 className="font-display text-2xl">{t("network.franchise.provides.title")}</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5">{["p1", "p2", "p3", "p4"].map((p) => <li key={p}>{t(`network.franchise.provides.${p}`)}</li>)}</ul>
            <h3 className="mt-6 font-medium">{t("network.franchise.profiles")}</h3><p className="mt-1 text-muted">{t("network.franchise.profileList")}</p></Card>
        </div>
        <Card className="mt-10 p-6" id="apply"><h2 className="mb-6 font-display text-2xl">{t("network.form.submit")}</h2><ApplicationForm t={t} kinds={["franchise", "landlord"]} /></Card>
      </Container>
    </>
  );
}
