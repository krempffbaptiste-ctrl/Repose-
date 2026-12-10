import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { Container } from "@/components/ui/primitives";

const NAV = ["overview", "bookings", "access", "subscription", "rewards", "invoices", "favorites", "sport", "health", "corporate", "notifications", "profile", "security", "privacy"] as const;
const HREF: Record<(typeof NAV)[number], string> = { overview: "/account", bookings: "/account/bookings", access: "/access", subscription: "/account/subscription", rewards: "/account/rewards", invoices: "/account/invoices", favorites: "/account/favorites", sport: "/account/sport", health: "/health/appointments", corporate: "/corporate", notifications: "/account/notifications", profile: "/account/profile", security: "/account/security", privacy: "/account/privacy" };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/account");
  const { t } = await getI18n();
  return (
    <Container className="grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <nav aria-label="RIPOSE ID" className="lg:sticky lg:top-24 lg:self-start">
        <ul className="flex gap-1 overflow-x-auto pb-2 text-sm lg:flex-col lg:overflow-visible">
          {NAV.map((k) => <li key={k} className="shrink-0"><Link href={HREF[k]} className="block rounded-xl px-3 py-2 hover:bg-surface-2">{t(`account.nav.${k}`)}</Link></li>)}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
