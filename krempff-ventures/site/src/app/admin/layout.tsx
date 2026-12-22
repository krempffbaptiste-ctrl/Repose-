import type { Metadata } from "next";
import { Shell } from "@/components/shell";
import { requireAdmin } from "@/server/auth";
export const metadata: Metadata = { title: "Administration" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <Shell user={user} links={[["/admin", "Tableau de bord"], ["/admin/dossiers", "Dossiers"], ["/admin/rendez-vous", "Rendez-vous"], ["/admin/messages", "Messages"], ["/admin/offres", "Offres"]]}>{children}</Shell>;
}
