import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: `RIPOSE CONNECT — ${t("connect.home.title")}`, template: "%s · RIPOSE CONNECT" },
    description: t("connect.home.lead"),
    openGraph: { type: "website", siteName: "RIPOSE CONNECT", title: "RIPOSE CONNECT", description: t("connect.home.lead"), images: ["/connect/range.webp"] },
  };
}
export default function ConnectLayout({ children }: { children: React.ReactNode }) {
  return <div className="connect text-foreground">{children}</div>;
}
