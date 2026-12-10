import { getI18n } from "@/i18n/server";
import { Container, EmptyState } from "@/components/ui/primitives";

/** Served by the service worker when the network is unavailable. Access codes are never cached: exiting a space never depends on the app. */
export default async function Offline() {
  const { t } = await getI18n();
  return <Container className="py-20"><EmptyState asHeading title={t("common.offline.title")} description={t("common.offline.text")} /></Container>;
}
