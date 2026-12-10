"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { BookingError, confirmFreeBooking, createBooking } from "@/server/booking";
import { startPayment } from "@/server/payments";
import { parseItem, readCart, writeCart, type CartItem } from "@/server/cart";
import { consumeIncludedAccess, linkIncludedAccess, releaseIncludedAccess } from "@/server/subscriptions";
import { payBookingWithCorporate } from "@/server/corporate";
import { sql, withUser } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { safeNext } from "@/lib/safe-redirect";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function itemsFromForm(form: FormData): CartItem[] {
  const base = {
    serviceId: String(form.get("serviceId") ?? ""),
    resourceId: (form.get("resourceId") as string) || null,
    classSessionId: (form.get("classSessionId") as string) || null,
    startsAt: String(form.get("startsAt") ?? ""),
    durationMin: Number(form.get("durationMin") ?? 0),
    quantity: Number(form.get("quantity") ?? 1) || 1,
  };
  const weeks = Math.min(8, Math.max(1, Number(form.get("weeks") ?? 1) || 1));
  const out: CartItem[] = [];
  for (let w = 0; w < weeks; w++) {
    const it = parseItem({ ...base, startsAt: new Date(new Date(base.startsAt).getTime() + w * 7 * 86400_000).toISOString() });
    if (it) out.push(it);
  }
  return out;
}

const ACCESS_KIND: Record<string, string> = { "access.toilet": "toilet", "access.shower": "shower", "access.locker_room": "locker_room" };

async function checkout(userId: string, locationId: string, items: CartItem[], promo: string | null, corpId: string | null = null): Promise<never> {
  if (!(await rateLimit(`book:${userId}`, 30, 600))) redirect(`/book/cart?error=rateLimited`);
  // subscription quotas for sanitary access (bounded, never unlimited)
  const keys = await sql<{ id: string; key: string }[]>`select id, key from services where id = any(${items.map((i) => i.serviceId)}::uuid[])`;
  const keyOf = new Map(keys.map((k) => [k.id, k.key]));
  const prepared = [];
  const usageIds: string[] = [];
  for (const it of items) {
    const kind = ACCESS_KIND[keyOf.get(it.serviceId) ?? ""];
    const usage = kind ? await consumeIncludedAccess(userId, kind) : null;
    if (usage) usageIds.push(usage);
    prepared.push({ ...it, startsAt: new Date(it.startsAt), priceOverrideCents: usage ? 0 : undefined });
  }
  let bookingId: string;
  let total: number;
  try {
    const b = await createBooking({ userId, locationId, items: prepared, promoCode: promo, source: "web" });
    bookingId = b.bookingId; total = b.totalCents;
  } catch (e) {
    await releaseIncludedAccess(usageIds);
    const code = e instanceof BookingError ? e.code : "generic";
    redirect(`/book/cart?error=${encodeURIComponent(code)}`);
  }
  await linkIncludedAccess(usageIds, bookingId);
  await writeCart(null);
  if (total === 0) {
    const allIncluded = prepared.every((p) => p.priceOverrideCents === 0);
    await confirmFreeBooking(userId, bookingId, allIncluded ? "subscription" : "free_rule");
    redirect(`/account/bookings/${bookingId}?paid=1`);
  }
  if (corpId) {
    // The booking is created (held) either way; if the company account refuses, the user can still pay personally.
    let corpError: string | null = null;
    try { await payBookingWithCorporate(userId, bookingId, corpId); }
    catch (e) { corpError = e instanceof BookingError ? e.code : "generic"; }
    redirect(corpError ? `/account/bookings/${bookingId}?error=${encodeURIComponent(corpError)}` : `/account/bookings/${bookingId}?paid=1`);
  }
  const { redirectUrl } = await startPayment(userId, "booking", bookingId);
  redirect(redirectUrl);
}

/** "Book now": single item (or recurring series) straight to payment. */
export async function bookNowAction(form: FormData) {
  const locationId = String(form.get("locationId") ?? "");
  const items = itemsFromForm(form);
  const user = await requireUser(`/book?${String(form.get("returnQuery") ?? "")}`);
  if (!items.length) redirect("/book?error=invalid_items");
  await checkout(user.id, locationId, items, (form.get("promo") as string) || null);
}

export async function addToCartAction(form: FormData) {
  const locationId = String(form.get("locationId") ?? "");
  const items = itemsFromForm(form);
  const cart = await readCart();
  if (cart && cart.locationId !== locationId) redirect("/book/cart?error=oneLocation");
  const next = { locationId, items: [...(cart?.items ?? []), ...items].slice(0, 10) };
  await writeCart(next);
  redirect("/book/cart?added=1");
}

export async function removeFromCartAction(form: FormData) {
  const idx = Number(form.get("index"));
  const cart = await readCart();
  if (cart) await writeCart({ ...cart, items: cart.items.filter((_, i) => i !== idx) });
  redirect("/book/cart");
}
export async function clearCartAction() {
  await writeCart(null);
  redirect("/book/cart");
}
export async function checkoutCartAction(form: FormData) {
  const user = await requireUser("/book/cart");
  const cart = await readCart();
  if (!cart) redirect("/book/cart");
  const corp = String(form.get("corp") ?? "");
  const corpId = /^[0-9a-f-]{36}$/i.test(corp) ? corp : null;
  await checkout(user.id, cart.locationId, cart.items, (form.get("promo") as string) || null, corpId);
}

export async function joinWaitlistAction(form: FormData) {
  const user = await requireUser();
  const sessionId = String(form.get("classSessionId") ?? "");
  if (!UUID_RE.test(sessionId)) redirect("/book");
  if (!(await rateLimit(`waitlist:${user.id}`, 20, 3600))) redirect("/book");
  const [s] = await sql<{ location_id: string; service_id: string }[]>`select location_id, service_id from class_sessions where id = ${sessionId}`;
  if (!s) redirect("/book");
  await withUser(user.id, (tx) => tx`insert into waitlist_entries (user_id, location_id, service_id, class_session_id) values (${user.id}, ${s.location_id}, ${s.service_id}, ${sessionId})`);
  const back = safeNext(form.get("back"), "/book");
  redirect(`${back}${back.includes("?") ? "&" : "?"}waitlisted=1`);
}
