import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { Alert, Card, Container, PageHeader } from "@/components/ui/primitives";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("legal.cookies.title") };
}
const ROWS: [string, string, string][] = [["ripose_session", "c1", "30 j"], ["ripose_locale", "c2", "1 an"], ["ripose_theme", "c3", "1 an"], ["ripose_consent", "c4", "6 mois"], ["ripose_cart", "c5", "6 h"]];
export default async function CookiesPage() {
  const { t } = await getI18n();
  return (
    <Container className="max-w-3xl py-10">
      <PageHeader title={t("legal.cookies.title")} description={t("legal.updated")} />
      <Alert tone="warning">{t("legal.draft")}</Alert>
      <p className="mt-6 text-muted">{t("legal.cookies.intro")}</p>
      <Card className="mt-6 overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-border text-left text-muted"><th className="p-3">{t("legal.cookies.name")}</th><th className="p-3">{t("legal.cookies.purpose")}</th><th className="p-3">{t("legal.cookies.duration")}</th></tr></thead>
        <tbody>{ROWS.map(([n, k, d]) => <tr key={n} className="border-b border-border last:border-0"><td className="p-3 font-mono text-xs">{n}</td><td className="p-3">{t(`legal.cookies.${k}`)}</td><td className="p-3">{d}</td></tr>)}</tbody>
      </table></Card>
      <p className="mt-6 text-sm text-muted">{t("legal.cookies.manage")}</p>
    </Container>
  );
}
