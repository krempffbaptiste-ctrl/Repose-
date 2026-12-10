import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

export const CART_COOKIE = "ripose_cart";
const itemSchema = z.object({
  serviceId: z.string().uuid(),
  resourceId: z.string().uuid().nullable().optional(),
  classSessionId: z.string().uuid().nullable().optional(),
  startsAt: z.string().datetime(),
  durationMin: z.number().int().min(5).max(4320),
  quantity: z.number().int().min(1).max(50).optional(),
});
const cartSchema = z.object({ locationId: z.string().uuid(), items: z.array(itemSchema).max(10) });
export type Cart = z.infer<typeof cartSchema>;
export type CartItem = z.infer<typeof itemSchema>;

/** Cart lives in a cookie (no PII). Everything is re-validated and re-priced server-side at checkout. */
export async function readCart(): Promise<Cart | null> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = cartSchema.safeParse(JSON.parse(Buffer.from(raw, "base64url").toString("utf8")));
    return parsed.success && parsed.data.items.length ? parsed.data : null;
  } catch { return null; }
}
export async function writeCart(cart: Cart | null) {
  const jar = await cookies();
  if (!cart || !cart.items.length) { jar.delete(CART_COOKIE); return; }
  jar.set(CART_COOKIE, Buffer.from(JSON.stringify(cart)).toString("base64url"), { path: "/", httpOnly: true, sameSite: "lax", maxAge: 3600 * 6 });
}
export function parseItem(v: unknown): CartItem | null {
  const r = itemSchema.safeParse(v);
  return r.success ? r.data : null;
}
