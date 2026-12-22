import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import "./globals.css";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: { default: "RIPOSE TEAM", template: "%s · RIPOSE TEAM" }, description: t("brand.signature"), applicationName: "RIPOSE TEAM", icons: { icon: "/icon.svg" }, appleWebApp: { capable: true, title: "RIPOSE TEAM", statusBarStyle: "default" }, robots: { index: false, follow: false } };
}
export const viewport: Viewport = { themeColor: "#0B1F3A", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection(); // every page is personal: never prerendered
  const { locale } = await getI18n();
  return <html lang={locale}><body className="min-h-dvh"><I18nProvider locale={locale}>{children}</I18nProvider></body></html>;
}
