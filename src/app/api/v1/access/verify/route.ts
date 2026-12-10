import { z } from "zod";
import { authenticateDevice, verifyAccess } from "@/server/access";

const schema = z.object({ token: z.string().max(400).optional(), pin: z.string().regex(/^\d{6}$/).optional() }).refine((v) => !!v.token !== !!v.pin, "token xor pin");

/**
 * Called by an access reader (door controller, locker, kiosk). Auth: `Authorization: Device <key>`.
 * The response only tells the device whether to unlock; the device keeps mechanical free egress.
 * The precise denial reason is never sent to the device (it would help guessing codes): it is kept in
 * access_events and shown to staff in the operations reader console.
 */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const device = await authenticateDevice(auth.startsWith("Device ") ? auth.slice(7).trim() : null);
  if (!device) return Response.json({ error: "unauthorized_device" }, { status: 401 });
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "bad_request" }, { status: 400 });
  const r = await verifyAccess(device, body.data);
  const granted = r.result === "granted";
  return Response.json({ result: granted ? "granted" : "denied", unlock: granted, simulated: r.simulated }, { status: r.result === "denied_rate_limited" ? 429 : 200, headers: { "cache-control": "no-store" } });
}
