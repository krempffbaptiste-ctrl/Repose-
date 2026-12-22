import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "KREMPFF VENTURES, agence entrepreneuriale", template: "%s | KREMPFF VENTURES" },
  description: "Nous accompagnons les entrepreneurs, de l'idée à l'entreprise viable. Diagnostic gratuit, abonnement facultatif, rémunération variable transparente.",
  openGraph: { siteName: "KREMPFF VENTURES", locale: "fr_FR", type: "website" },
  robots: process.env.ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#0B1B33" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await headers(); // rendu dynamique : nécessaire au nonce CSP
  return <html lang="fr"><body>{children}</body></html>;
}
