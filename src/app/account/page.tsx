import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myBookings, walletSummary } from "@/server/account";
import { Alert, Card, EmptyState, PageHeader } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { BookingRow } from "@/components/booking-row";
import { formatMoney } from "@/lib/utils";

export default async function AccountPage() {
  const { t, locale } = await getI18n();
  const user = await requireUser("/account");
  const [w, bookings] = await Promise.all([walletSummary(user.id), myBookings(user.id)]);
  const upcoming = bookings.filter((b) => b.last_end && b.last_end > new Date() && ["confirmed", "checked_in", "pending_payment"].includes(b.status)).reverse();
  const tiles: [string, string, string][] = [
    [t("account.overview.activePasses"), String(w.activeGrants), "/access"],
    [t("account.overview.points"), String(w.points), "/account/rewards"],
    [t("account.overview.credits"), formatMoney(w.creditCents + w.planCredits, user.currency, locale), "/account/rewards"],
    [t("account.overview.plan"), w.plan.toUpperCase(), "/account/subscription"],
  ];
  return (
    <>
      <PageHeader eyebrow={t("account.overview.title")} title={t("account.overview.hello", { name: user.displayName })} description={t("account.overview.description")} />
      {!user.emailVerified && <div className="mb-4"><Alert tone="warning">{t("account.overview.verifyEmail", { email: user.email })}</Alert></div>}
      {user.isDemo && <div className="mb-4"><Alert>{t("account.overview.demoAccount")}</Alert></div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([l, v, href]) => <Link key={l} href={href}><Card className="p-4 transition hover:border-foreground/30"><p className="text-xs text-muted">{l}</p><p className="mt-1 font-display text-2xl">{v}</p></Card></Link>)}
      </div>
      <h2 className="mb-3 mt-10 font-display text-2xl">{t("account.overview.upcoming")}</h2>
      {upcoming.length ? <ul className="space-y-3">{upcoming.map((b) => <li key={b.id}><BookingRow b={b} t={t} locale={locale} /></li>)}</ul>
        : <EmptyState title={t("account.overview.noUpcoming")} action={<Link href="/book" className={buttonVariants()}>{t("common.actions.bookNow")}</Link>} />}
    </>
  );
}
