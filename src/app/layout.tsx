import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { getI18n } from "@/i18n/server";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BottomNav, CookieBanner, SwRegister } from "@/components/layout/client-controls";
import { ChromeSwitch } from "@/components/connect/chrome-switch";
import { ConnectHeader } from "@/components/connect/header";
import { ConnectFooter } from "@/components/connect/footer";
import { env } from "@/server/env";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    metadataBase: new URL(env.APP_URL),
    title: { default: `RIPOSE — ${t("common.brand.slogan")}`, template: "%s · RIPOSE" },
    description: t("common.footer.tagline"),
    applicationName: "RIPOSE",
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: "RIPOSE", statusBarStyle: "black-translucent" },
    openGraph: { type: "website", siteName: "RIPOSE", title: `RIPOSE — ${t("common.brand.slogan")}`, description: t("common.footer.tagline") },
    icons: { icon: "/icon.svg", apple: "/icon-192.png" },
  };
}
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F8F7F4" }, { media: "(prefers-color-scheme: dark)", color: "#0B1320" }],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `(function(){try{var m=document.cookie.match(/ripose_theme=(\\w+)/);var t=m?m[1]:'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark')}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { t, locale, dir } = await getI18n();
  const jar = await cookies();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const theme = jar.get("ripose_theme")?.value;
  const consent = jar.get("ripose_consent")?.value;
  return (
    <html lang={locale} dir={dir} className={theme === "dark" ? "dark" : undefined} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <ChromeSwitch main={<Header />} connect={<ConnectHeader />} />
        <main id="main" tabIndex={-1} className="focus:outline-none">{children}</main>
        <ChromeSwitch main={<><Footer /><BottomNav labels={{ home: t("common.mobile.home"), explore: t("common.mobile.explore"), book: t("common.mobile.book"), access: t("common.mobile.access"), profile: t("common.mobile.profile"), nav: t("common.nav.mobileNav") }} /></>} connect={<ConnectFooter />} />
        {!consent && <CookieBanner privacyHref="/legal/cookies" labels={{ title: t("common.cookie.title"), text: t("common.cookie.text"), accept: t("common.cookie.accept"), refuse: t("common.cookie.refuse") }} />}
        <SwRegister />
      </body>
    </html>
  );
}
