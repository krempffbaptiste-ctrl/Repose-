import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { Container, EmptyState } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { robots: { index: false } };
export default async function Forbidden() {
  const { t } = await getI18n();
  return <Container className="py-20"><EmptyState asHeading title={t("common.errors.forbidden")} description={t("common.errors.forbiddenText")} action={<Link href="/" className={buttonVariants()}>{t("common.nav.home")}</Link>} /></Container>;
}
