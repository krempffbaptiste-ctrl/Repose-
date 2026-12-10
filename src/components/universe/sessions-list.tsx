import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { upcomingSessions } from "@/server/universes-catalog";
import { Badge } from "@/components/ui/primitives";
import { formatDateTime, formatMoney, tr } from "@/lib/utils";

export async function SessionsList({ universe }: { universe: string }) {
  const { t, locale } = await getI18n();
  const sessions = await upcomingSessions(universe);
  return (
    <section className="mt-16">
      <h2 className="font-display text-3xl">{t("universes.shared.sessions")}</h2>
      {!sessions.length ? <p className="mt-4 text-sm text-muted">{t("universes.shared.noSessions")}</p> : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => {
            const left = s.capacity - s.booked;
            return (
              <li key={s.id} className="flex flex-col rounded-[1.25rem] border border-border bg-surface p-5">
                <p className="text-xs text-muted">{formatDateTime(s.starts_at, locale, s.timezone)} · {s.locationName}</p>
                <h3 className="mt-1 font-medium">{tr(s.title, locale)}</h3>
                {s.coach_name && <p className="text-sm text-muted">{t("booking.slot.with", { name: s.coach_name })}</p>}
                <div className="mt-3 flex flex-1 items-end justify-between gap-2">
                  <Badge tone={left > 0 ? "sage" : "warning"}>{left > 0 ? t("universes.shared.spotsLeft", { n: left }) : t("universes.shared.full")}</Badge>
                  {s.price_cents != null && <span className="text-sm font-medium">{formatMoney(s.price_cents, s.currency, locale)}</span>}
                </div>
                <Link href={`/book?location=${s.locationSlug}&service=${encodeURIComponent(s.service_key)}`} className="mt-3 text-sm font-semibold underline-offset-4 hover:underline">{t("universes.shared.bookSession")} →</Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
