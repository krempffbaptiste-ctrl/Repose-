import { errKey } from "@/i18n/errors";
import Link from "next/link";
import { getI18n } from "@/i18n/server";
import { readCart } from "@/server/cart";
import { getCurrentUser } from "@/server/auth";
import { createBooking, BookingError } from "@/server/booking";
import { sql } from "@/server/db";
import { Alert, Card, Container, EmptyState, Input, Label, PageHeader } from "@/components/ui/primitives";
import { Button, buttonVariants } from "@/components/ui/button";
import { SimulationBadge } from "@/components/simulation-badge";
import { formatDateTime, formatDuration, formatMoney, tr } from "@/lib/utils";
import { myMemberships } from "@/server/corporate";
import { checkoutCartAction, clearCartAction, removeFromCartAction } from "../actions";

export default async function CartPage({ searchParams }: { searchParams: Promise<{ error?: string; added?: string; promo?: string }> }) {
  const { t, locale } = await getI18n();
  const sp = await searchParams;
  const cart = await readCart();
  const user = await getCurrentUser();
  const err = sp.error ? (sp.error === "oneLocation" ? t("booking.cart.oneLocation") : t(errKey(sp.error))) : null;
  if (!cart) return <Container className="py-10"><PageHeader title={t("booking.cart.title")} />{err && <Alert tone="danger">{err}</Alert>}<EmptyState title={t("booking.cart.empty")} action={<Link href="/book" className={buttonVariants()}>{t("common.nav.book")}</Link>} /></Container>;
  const [loc] = await sql<{ name: string; timezone: string; currency: string }[]>`select name, timezone, currency from locations where id = ${cart.locationId}`;
  const svc = await sql<{ id: string; name: Record<string, string> }[]>`select id, name from services where id = any(${cart.items.map((i) => i.serviceId)}::uuid[])`;
  const res = await sql<{ id: string; name: string }[]>`select id, name from resources where id = any(${cart.items.map((i) => i.resourceId).filter(Boolean) as string[]}::uuid[])`;
  const memberships = user ? await myMemberships(user.id) : [];
  let quote: Awaited<ReturnType<typeof createBooking>> | null = null;
  let qErr: string | null = null;
  if (user) {
    try { quote = await createBooking({ userId: user.id, locationId: cart.locationId, items: cart.items.map((i) => ({ ...i, startsAt: new Date(i.startsAt) })), promoCode: sp.promo || null, dryRun: true }); }
    catch (e) { qErr = e instanceof BookingError ? e.code : "generic"; }
  }
  return (
    <Container className="py-10">
      <PageHeader title={t("booking.cart.title")} description={`${loc?.name} · ${t("booking.cart.items", { n: cart.items.length })}`} />
      {sp.added && <div className="mb-4"><Alert tone="success">{t("booking.cart.added")}</Alert></div>}
      {(err || qErr) && <div className="mb-4"><Alert tone="danger">{err ?? t(errKey(qErr))}</Alert></div>}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <ul className="space-y-3">
          {cart.items.map((it, i) => (
            <li key={i}><Card className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">{tr(svc.find((s) => s.id === it.serviceId)?.name, locale)}{it.resourceId ? ` — ${res.find((r) => r.id === it.resourceId)?.name ?? ""}` : ""}{(it.quantity ?? 1) > 1 ? ` × ${it.quantity}` : ""}</p>
                <p className="text-sm text-muted">{formatDateTime(it.startsAt, locale, loc?.timezone)} · {formatDuration(it.durationMin, locale)}</p>
              </div>
              <div className="flex items-center gap-3">
                {quote?.lines?.[i] && <span className="font-medium">{formatMoney(quote.lines[i]!.totalCents, quote.currency, locale)}</span>}
                <form action={removeFromCartAction}><input type="hidden" name="index" value={i} /><Button type="submit" variant="ghost" size="sm">{t("booking.cart.remove")}</Button></form>
              </div>
            </Card></li>
          ))}
          <li><form action={clearCartAction}><Button type="submit" variant="link" size="sm">{t("booking.cart.clear")}</Button></form></li>
        </ul>
        <Card className="h-fit p-6">
          {quote && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt>{t("booking.summary.subtotal")}</dt><dd>{formatMoney(quote.subtotalCents ?? 0, quote.currency, locale)}</dd></div>
              {(quote.discountCents ?? 0) > 0 && <div className="flex justify-between text-success"><dt>{t("booking.summary.discount")}</dt><dd>−{formatMoney(quote.discountCents ?? 0, quote.currency, locale)}</dd></div>}
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>{t("booking.summary.total")}</dt><dd>{formatMoney(quote.totalCents, quote.currency, locale)}</dd></div>
            </dl>
          )}
          <form method="get" className="mt-4 flex items-end gap-2">
            <div className="flex-1"><Label htmlFor="promo">{t("booking.summary.promo")}</Label><Input id="promo" name="promo" defaultValue={sp.promo ?? ""} /></div>
            <Button type="submit" variant="secondary">{t("booking.summary.apply")}</Button>
          </form>
          <p className="mt-4 text-xs text-muted">{t("booking.summary.policy")}</p>
          {user ? (
            <>
              <form action={checkoutCartAction} className="mt-4"><input type="hidden" name="promo" value={sp.promo ?? ""} /><Button type="submit" size="lg" className="w-full" disabled={!!qErr}>{t("booking.cart.checkout")}</Button></form>
              {memberships.filter((m) => m.currency === loc?.currency).map((m) => (
                <form key={m.corporate_account_id} action={checkoutCartAction} className="mt-2">
                  <input type="hidden" name="promo" value={sp.promo ?? ""} /><input type="hidden" name="corp" value={m.corporate_account_id} />
                  <Button type="submit" variant="secondary" className="w-full" disabled={!!qErr}>{t("booking.cart.payCorporate", { name: m.name })}</Button>
                </form>
              ))}
            </>
          ) : <Link href="/auth/login?next=/book/cart" className={buttonVariants({ size: "lg", className: "mt-4 w-full" })}>{t("booking.summary.loginToBook")}</Link>}
          <div className="mt-4"><SimulationBadge label={t("common.simulation.payment")} /></div>
        </Card>
      </div>
    </Container>
  );
}
