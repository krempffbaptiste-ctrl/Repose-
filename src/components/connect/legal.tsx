import { getI18n } from "@/i18n/server";
import { Alert, Container } from "@/components/ui/primitives";

export async function ConnectLegal({ ns, sections }: { ns: "terms" | "privacy"; sections: number }) {
  const { t } = await getI18n();
  return (
    <Container className="max-w-3xl pt-12 md:pt-16">
      <h1 className="font-display text-4xl md:text-5xl">{t(`connect.${ns}.title`)}</h1>
      <p className="mb-6 mt-3 text-muted">{t("legal.updated")}</p>
      <Alert tone="warning">{t("legal.draft")}</Alert>
      <div className="mt-10 space-y-9">{Array.from({ length: sections }, (_, i) => i + 1).map((i) => <section key={i}><h2 className="font-display text-2xl">{t(`connect.${ns}.s${i}t`)}</h2><p className="mt-2 leading-relaxed text-foreground/85">{t(`connect.${ns}.s${i}b`)}</p></section>)}</div>
    </Container>
  );
}
