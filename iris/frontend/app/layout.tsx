import type { Metadata, Viewport } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "IRIS VISION AI — See beyond the image",
  description: "Photo analysis platform: measurements, detection, OCR, pose, annotations and a visual assistant.",
};

export const viewport: Viewport = { themeColor: "#03050b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
