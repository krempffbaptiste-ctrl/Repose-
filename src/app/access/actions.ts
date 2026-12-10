"use server";
import QRCode from "qrcode";
import { requireUser } from "@/server/auth";
import { getAccessCredentials } from "@/server/access";
import { rateLimit } from "@/server/rate-limit";

export async function refreshAccessAction(grantId: string) {
  const u = await requireUser();
  if (!/^[0-9a-f-]{36}$/.test(grantId)) return null;
  if (!(await rateLimit(`qr:${u.id}`, 120, 600))) return null;
  const c = await getAccessCredentials(u.id, grantId);
  if (!c) return null;
  const svg = c.token ? await QRCode.toString(c.token, { type: "svg", errorCorrectionLevel: "M", margin: 1, color: { dark: "#101010", light: "#FFFFFF" } }) : null;
  return { active: c.active, svg, pin: c.pin, expiresInSec: c.expiresInSec, issuedAt: Date.now() };
}
