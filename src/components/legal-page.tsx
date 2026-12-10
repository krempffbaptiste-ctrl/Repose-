import { getI18n } from "@/i18n/server";
import { Alert, Container, PageHeader } from "@/components/ui/primitives";

/** Renders legal.<ns>.s{n}t / s{n}b sections. */
export async function LegalPage({ ns, sections }: { ns: "mentions" | "privacy" | "terms"; sections: number }) {
  const { t } = await getI18n();
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader title={t(`legal.${ns}.title`)} description={t("legal.updated")} />
      <Alert tone="warning">{t("legal.draft")}</Alert>
      <div className="mt-8 space-y-8">
        {Array.from({ length: sections }, (_, i) => i + 1).map((i) => (
          <section key={i}><h2 className="font-display text-2xl">{t(`legal.${ns}.s${i}t`)}</h2><p className="mt-2 leading-relaxed text-muted">{t(`legal.${ns}.s${i}b`)}</p></section>
        ))}
      </div>
    </Container>
  );
}
