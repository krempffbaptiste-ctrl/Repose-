import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "../club/styles.css";

export const metadata: Metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"), title: { default: "SUDORA", template: "%s | SUDORA" }, applicationName: "SUDORA" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B1530" };
export default function Layout({ children }: { children: ReactNode }) { return <html lang="fr"><body>{children}</body></html>; }
