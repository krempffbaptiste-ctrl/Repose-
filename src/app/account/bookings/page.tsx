import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { myBookings } from "@/server/account";
import { EmptyState, PageHeader } from "@/components/ui/primitives";
import { BookingRow } from "@/components/booking-row";

export default async function BookingsPage() {
  const { t, locale } = await getI18n();
  const user = await requireUser("/account/bookings");
  const all = await myBookings(user.id);
  const now = new Date();
  const upcoming = all.filter((b) => b.last_end && b.last_end > now && !["cancelled", "expired"].includes(b.status)).reverse();
  const past = all.filter((b) => !upcoming.includes(b));
  return (
    <>
      <PageHeader title={t("account.bookings.title")} />
      {!all.length && <EmptyState title={t("account.bookings.empty")} />}
      {upcoming.length > 0 && <><h2 className="mb-3 font-display text-xl">{t("account.bookings.upcoming")}</h2><ul className="mb-8 space-y-3">{upcoming.map((b) => <li key={b.id}><BookingRow b={b} t={t} locale={locale} /></li>)}</ul></>}
      {past.length > 0 && <><h2 className="mb-3 font-display text-xl">{t("account.bookings.past")}</h2><ul className="space-y-3">{past.map((b) => <li key={b.id}><BookingRow b={b} t={t} locale={locale} /></li>)}</ul></>}
    </>
  );
}
