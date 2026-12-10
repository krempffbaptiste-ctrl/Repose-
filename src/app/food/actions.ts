"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth";
import { cancelPendingOrder, createOrder } from "@/server/food";
import { startPayment } from "@/server/payments";
import { BookingError } from "@/server/booking";
import { rateLimit } from "@/server/rate-limit";

const KNOWN = ["invalid_items", "out_of_stock", "location_not_open", "not_cancellable"];
const code = (e: unknown) => (e instanceof BookingError && KNOWN.includes(e.code) ? e.code : (console.error(e), "generic"));

export async function placeOrderAction(form: FormData) {
  const slug = String(form.get("slug") ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 80);
  const u = await requireUser(`/food?location=${slug}`);
  const locationId = z.string().uuid().safeParse(form.get("locationId"));
  if (!locationId.success) redirect("/food");
  if (!(await rateLimit(`food-order:${u.id}`, 20, 600))) redirect(`/food?location=${slug}&error=generic`);
  const lines: { productId: string; quantity: number }[] = [];
  for (const [k, v] of form.entries()) {
    if (!k.startsWith("qty_")) continue;
    const id = k.slice(4);
    const q = Math.floor(Number(v));
    if (z.string().uuid().safeParse(id).success && Number.isFinite(q) && q > 0) lines.push({ productId: id, quantity: Math.min(q, 20) });
  }
  if (!lines.length) redirect(`/food?location=${slug}&error=invalid_items#menu`);
  let target: string;
  try {
    const { orderId } = await createOrder(u.id, locationId.data, lines);
    target = (await startPayment(u.id, "order", orderId)).redirectUrl;
  } catch (e) {
    redirect(`/food?location=${slug}&error=${code(e)}#menu`);
  }
  redirect(target);
}

export async function payOrderAction(form: FormData) {
  const u = await requireUser();
  const id = String(form.get("orderId"));
  let target: string;
  try { target = (await startPayment(u.id, "order", id)).redirectUrl; }
  catch (e) { redirect(`/food/orders/${id}?error=${code(e)}`); }
  redirect(target);
}

export async function cancelOrderAction(form: FormData) {
  const u = await requireUser();
  const id = String(form.get("orderId"));
  try { await cancelPendingOrder(u.id, id); }
  catch (e) { redirect(`/food/orders/${id}?error=${code(e)}`); }
  redirect(`/food/orders/${id}?cancelled=1`);
}
