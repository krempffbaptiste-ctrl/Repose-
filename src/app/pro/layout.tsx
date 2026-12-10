import type { Metadata } from "next";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser, hasPerm } from "@/server/auth";
import { Container } from "@/components/ui/primitives";

export const metadata: Metadata = { robots: { index: false } };

export default async function ProLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser("/pro");
  const { t } = await getI18n();
  const [prac, coach] = await Promise.all([hasPerm(u.id, "practitioner.portal"), hasPerm(u.id, "coach.portal")]);
  return (
    <Container className="py-8">
      {prac && coach && (
        <nav aria-label={t("pro.title")} className="mb-6 flex gap-2 text-sm">
          <Link href="/pro" className="rounded-full border border-border px-4 py-2 hover:bg-surface-2">{t("pro.nav.practitioner")}</Link>
          <Link href="/pro/coach" className="rounded-full border border-border px-4 py-2 hover:bg-surface-2">{t("pro.nav.coach")}</Link>
        </nav>
      )}
      {children}
    </Container>
  );
}
