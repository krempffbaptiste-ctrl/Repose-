import Link from "next/link";
import type { BookingListRow } from "@/server/account";
import type { TFn } from "@/i18n/translate";
import { Badge, Card } from "@/components/ui/primitives";
import { formatDateTime, formatMoney } from "@/lib/utils";

export function BookingRow({ b, t, locale }: { b: BookingListRow; t: TFn; locale: string }) {
  const tone = b.status === "confirmed" || b.status === "checked_in" ? "success" : b.status === "pending_payment" ? "warning" : "neutral";
  return (
    <Link href={`/account/bookings/${b.id}`} className="block">
      <Card className="flex flex-wrap items-center gap-4 p-4 transition hover:border-foreground/30">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{b.services.map((s) => t(`common.universes.${s.split(".")[0]}`)).filter((v, i, a) => a.indexOf(v) === i).join(" · ")}</p>
          <p className="text-sm text-muted">{b.location_name} · {b.first_start ? formatDateTime(b.first_start, locale, b.timezone) : ""}</p>
          <p className="text-xs text-muted">{t("account.bookings.reference")} {b.reference}</p>
        </div>
        <Badge tone={tone as never}>{t(`common.bookingStatus.${b.status}`)}</Badge>
        <span className="font-medium">{formatMoney(b.total_cents, b.currency, locale)}</span>
      </Card>
    </Link>
  );
}
