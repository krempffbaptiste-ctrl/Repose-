import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";
import { Alert, Card, Container } from "@/components/ui/primitives";
import { ApplicationForm } from "@/components/network/application-form";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("network.partners.title"), description: t("network.partners.lead") };
}

export default async function PartnersPage() {
  const { t } = await getI18n();
  // Only partners with a signed contract (and not demo data) may be shown publicly.
  const signed = await sql<{ id: string; name: string; kind: string }[]>`select id, name, kind from partners where status = 'signed' and contract_signed_at is not null and not is_demo order by name`;
  return (
    <Container className="py-14">
      <p className="text-xs font-semibold tracking-[0.25em] text-muted">{t("network.partners.eyebrow")}</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl">{t("network.partners.title")}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{t("network.partners.lead")}</p>
      <div className="mt-8">{signed.length ? <ul className="grid gap-3 sm:grid-cols-3">{signed.map((p) => <li key={p.id}><Card className="p-4 font-medium">{p.name}</Card></li>)}</ul> : <Alert>{t("network.partners.none")}</Alert>}</div>
      <Card className="mt-8 p-6"><h2 className="font-display text-2xl">{t("network.partners.offer")}</h2><p className="mt-3">{t("network.partners.offerList")}</p></Card>
      <Card className="mt-10 p-6"><h2 className="mb-6 font-display text-2xl">{t("network.partners.contact")}</h2><ApplicationForm t={t} kinds={["travel_partner", "institutional_partner", "landlord"]} submitLabel={t("network.form.submitPartner")} /></Card>
    </Container>
  );
}
