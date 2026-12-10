import { errKey } from "@/i18n/errors";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { cancellationPolicy } from "@/server/booking";
import { integrations } from "@/server/env";
import { SimulationBadge } from "@/components/simulation-badge";
import { Alert, Badge, Card, Field, PageHeader, Select, Textarea } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { ActionForm, SubmitButton } from "@/components/forms";
import { formatDateTime, formatMoney, formatTime, tr } from "@/lib/utils";
import { cancelBookingAction, payBookingAction, reportAction, reviewAction } from "../../actions";

type Item = { id: string; status: string; starts_at: Date; ends_at: Date; quantity: number; total_cents: number; service_key: string; service_name: Record<string, string>; resource_name: string | null; category: string | null; extended_from: string | null };

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await requireUser(`/account/bookings/${id}`);
  const { t, locale } = await getI18n();
  const data = await withUser(user.id, async (tx) => {
    const [b] = await tx<{ id: string; reference: string; status: string; total_cents: number; discount_cents: number; tax_cents: number; currency: string; hold_expires_at: Date | null; location_name: string; location_slug: string; timezone: string; location_id: string }[]>`
      select b.id, b.reference, b.status, b.total_cents, b.discount_cents, b.tax_cents, b.currency, b.hold_expires_at, l.name as location_name, l.slug as location_slug, l.timezone, l.id as location_id
      from bookings b join locations l on l.id = b.location_id where b.id = ${id} and b.user_id = ${user.id}`;
    if (!b) return null;
    const items = await tx<Item[]>`select bi.id, bi.status, bi.starts_at, bi.ends_at, bi.quantity, bi.total_cents, s.key as service_key, s.name as service_name, r.name as resource_name, r.category, bi.extended_from
      from booking_items bi join services s on s.id = bi.service_id left join resources r on r.id = bi.resource_id where bi.booking_id = ${id} order by bi.starts_at`;
    const invoices = await tx<{ id: string; number: string; kind: string; total_cents: number; currency: string; issued_at: Date }[]>`
      select i.id, i.number, i.kind, i.total_cents, i.currency, i.issued_at from invoices i join payments p on p.id = i.payment_id where p.booking_id = ${id} order by i.issued_at`;
    const [review] = await tx<{ rating: number }[]>`select rating from reviews where booking_id = ${id}`;
    const [grants] = await tx<{ n: number }[]>`select count(*)::int as n from access_grants where booking_item_id in (select id from booking_items where booking_id = ${id}) and status = 'active' and valid_until > now()`;
    return { b, items, invoices, review, activeGrants: grants?.n ?? 0 };
  });
  if (!data) notFound();
  const { b, items, invoices, review, activeGrants } = data;
  const firstStart = items[0]?.starts_at;
  const now = Date.now();
  const policy = firstStart ? cancellationPolicy(firstStart) : null;
  const cancellable = ["pending_payment", "confirmed"].includes(b.status) && firstStart && firstStart.getTime() > now;
  const reviewable = ["completed", "checked_in"].includes(b.status) && !review;
  const reportable = ["confirmed", "checked_in", "completed"].includes(b.status);
  const cabinItem = items.find((i) => i.status === "active" && i.service_key.startsWith("sleep.") && i.ends_at.getTime() > now && i.starts_at.getTime() - 10 * 60_000 < now);
  const tone = b.status === "confirmed" || b.status === "checked_in" ? "success" : b.status === "pending_payment" ? "warning" : "neutral";

  return (
    <>
      <PageHeader eyebrow={b.location_name} title={t("booking.detail.title", { ref: b.reference })} ><Badge tone={tone as never}>{t(`common.bookingStatus.${b.status}`)}</Badge></PageHeader>
      <div className="mb-6 space-y-3">
        {sp.paid && b.status === "confirmed" && <Alert tone="success">{t("booking.detail.paid")}</Alert>}
        {sp.ended && <Alert tone="success">{t("access.cabin.endDone")}</Alert>}
        {sp.cancelled && b.status === "cancelled" && (
          <Alert tone="success">
            {[t("booking.detail.cancelled"),
              sp.refunded && Number(sp.refunded) > 0 ? t("booking.detail.refunded", { amount: formatMoney(Number(sp.refunded), b.currency, locale) }) : "",
              sp.refundPending ? t("booking.detail.refundPending") : "",
              sp.noRefund ? t("booking.detail.noRefund") : ""].filter(Boolean).join(" ")}
            {sp.refunded && !integrations.stripe && <span className="ml-2 inline-block align-middle"><SimulationBadge label={t("common.simulation.payment")} /></span>}
          </Alert>
        )}
        {sp.error && <Alert tone="danger">{t(errKey(sp.error))}</Alert>}
        {b.status === "pending_payment" && b.hold_expires_at && <Alert tone="warning">{t("booking.detail.holdExpires", { time: formatTime(b.hold_expires_at, locale, b.timezone) })}</Alert>}
      </div>

      <div className="flex flex-wrap gap-3">
        {b.status === "pending_payment" && <form action={payBookingAction}><input type="hidden" name="bookingId" value={b.id} /><SubmitButton>{t("booking.detail.pay")} · {formatMoney(b.total_cents, b.currency, locale)}</SubmitButton></form>}
        {activeGrants > 0 && <Link href="/access" className={buttonVariants({ variant: "accent" })}>{t("booking.detail.access")}</Link>}
        {cabinItem && <Link href={`/cabin/${cabinItem.id}`} className={buttonVariants({ variant: "secondary" })}>{t("booking.detail.cabin")}</Link>}
        <Link href={`/locations/${b.location_slug}`} className={buttonVariants({ variant: "ghost" })}>{t("common.labels.location")}</Link>
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl">{t("booking.detail.items")}</h2>
      <Card className="divide-y divide-border">
        {items.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{tr(i.service_name, locale)}{i.resource_name ? ` · ${i.resource_name}` : ""}{i.quantity > 1 ? ` × ${i.quantity}` : ""}</p>
              <p className="text-sm text-muted">{formatDateTime(i.starts_at, locale, b.timezone)} → {formatTime(i.ends_at, locale, b.timezone)}</p>
            </div>
            {i.status === "cancelled" && <Badge>{t("common.bookingStatus.cancelled")}</Badge>}
            <span>{formatMoney(i.total_cents, b.currency, locale)}</span>
          </div>
        ))}
        <div className="space-y-1 p-4 text-sm">
          {b.discount_cents > 0 && <p className="flex justify-between"><span>{t("booking.summary.discount")}</span><span>−{formatMoney(b.discount_cents, b.currency, locale)}</span></p>}
          <p className="flex justify-between text-muted"><span>{t("booking.summary.vat")}</span><span>{formatMoney(b.tax_cents, b.currency, locale)}</span></p>
          <p className="flex justify-between text-base font-semibold"><span>{t("common.labels.total")}</span><span>{formatMoney(b.total_cents, b.currency, locale)}</span></p>
        </div>
      </Card>

      {invoices.length > 0 && <>
        <h2 className="mb-3 mt-8 font-display text-xl">{t("booking.detail.invoices")}</h2>
        <ul className="space-y-2">{invoices.map((inv) => <li key={inv.id}><Link className="underline underline-offset-4" href={`/account/invoices/${inv.id}`}>{t(`account.invoices.kind.${inv.kind}`)} {inv.number}</Link> · {formatMoney(inv.total_cents, inv.currency, locale)}</li>)}</ul>
      </>}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {cancellable && (
          <Card className="p-5">
            <h2 className="font-display text-xl">{t("booking.detail.cancel")}</h2>
            <p className="mt-2 text-sm text-muted">{b.status === "confirmed" && policy && !policy.refundable ? t("booking.detail.noRefund") : t("booking.summary.policy")}</p>
            <ActionForm action={cancelBookingAction} className="mt-4">
              <input type="hidden" name="bookingId" value={b.id} />
              <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" required className="h-4 w-4" /> {t("booking.detail.cancelConfirm")}</label>
              <SubmitButton variant="danger">{t("booking.detail.cancel")}</SubmitButton>
            </ActionForm>
          </Card>
        )}
        {reviewable && (
          <Card className="p-5">
            <h2 className="font-display text-xl">{t("booking.detail.review")}</h2>
            <ActionForm action={reviewAction} className="mt-4 space-y-3">
              <input type="hidden" name="bookingId" value={b.id} />
              <fieldset className="flex gap-2"><legend className="sr-only">{t("booking.detail.review")}</legend>
                {[1, 2, 3, 4, 5].map((n) => <label key={n} className="flex cursor-pointer items-center gap-1 rounded-lg border border-border px-3 py-2 text-sm has-[:checked]:border-foreground"><input type="radio" name="rating" value={n} required defaultChecked={n === 5} className="sr-only" />{"★".repeat(n)}</label>)}
              </fieldset>
              <Textarea name="comment" maxLength={2000} rows={3} aria-label={t("booking.detail.review")} />
              <SubmitButton>{t("common.actions.send")}</SubmitButton>
            </ActionForm>
          </Card>
        )}
        {review && <Card className="p-5"><p>{t("booking.detail.reviewThanks")} {"★".repeat(review.rating)}</p></Card>}
        {reportable && (
          <Card className="p-5">
            <h2 className="font-display text-xl">{t("booking.detail.report")}</h2>
            <p className="mt-2 text-sm text-muted">{t("booking.detail.reportText")}</p>
            <ActionForm action={reportAction} className="mt-4 space-y-3">
              <input type="hidden" name="bookingId" value={b.id} />
              <Field label={t("booking.detail.report")} htmlFor="kind">
                <Select id="kind" name="kind">{["dirty", "broken", "access_problem", "noise", "other"].map((k) => <option key={k} value={k}>{t(`booking.detail.reportKinds.${k}`)}</option>)}</Select></Field>
              <Textarea name="description" maxLength={2000} rows={3} aria-label={t("booking.detail.report")} />
              <SubmitButton variant="secondary">{t("common.actions.send")}</SubmitButton>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
