import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { configuratorDict } from "@/i18n/client-dict";
import { Container } from "@/components/ui/primitives";
import { Configurator } from "@/components/connect/configurator";
import { getCurrentUser } from "@/server/auth";
import { getSettings, listOptions, listProducts, listShippingRates } from "@/server/connect/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t("connect.config.title"), description: t("connect.price.indicative") };
}
export default async function ConfiguratorPage({ searchParams }: { searchParams: Promise<{ modele?: string }> }) {
  const { t, locale } = await getI18n();
  const [{ modele }, products, options, rates, s, user] = await Promise.all([searchParams, listProducts(), listOptions(), listShippingRates(), getSettings(), getCurrentUser()]);
  return (
    <Container className="pt-10 md:pt-14">
      <h1 className="mb-8 font-display text-4xl md:text-5xl">{t("connect.config.title")}</h1>
      <Configurator products={products} options={options} rates={rates} initial={products.find((p) => p.slug === modele)?.slug ?? null} signedIn={Boolean(user)} locale={locale} dict={configuratorDict(locale)}
        defaults={{ contactName: user?.displayName ?? "", email: user?.email ?? "" }}
        settings={{ direct_orders_enabled: s.direct_orders_enabled, terms_validated: s.terms_validated, large_order_threshold: s.large_order_threshold, vat_rate: s.vat_rate, seller_complete: s.seller_complete, payments_ready: s.payments_ready }} />
    </Container>
  );
}
