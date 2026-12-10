import "server-only";
import { hmac, safeEqual } from "./crypto";

/**
 * Signed, short-lived QR payload: RPS1.<grantId>.<nonce>.<expEpochSec>.<sig>
 * - nonce: 128-bit random stored on the grant (revocation / reuse checks are done in DB)
 * - exp: rotating expiry (default 60 s) so screenshots become useless quickly
 * - sig: HMAC-SHA256 over the other fields with ACCESS_TOKEN_SECRET
 */
export function signAccessToken(secret: string, grantId: string, nonce: Buffer, ttlSec = 60, nowMs = Date.now()) {
  const exp = Math.floor(nowMs / 1000) + ttlSec;
  const n = nonce.toString("base64url");
  const body = `RPS1.${grantId}.${n}.${exp}`;
  return `${body}.${hmac(secret, body).toString("base64url")}`;
}

export type ParsedToken = { grantId: string; nonce: Buffer; exp: number };
export type TokenError = "malformed" | "bad_signature" | "expired";

export function verifyAccessToken(secret: string, token: string, nowMs = Date.now()): ParsedToken | { error: TokenError } {
  if (token.length > 300) return { error: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 5 || parts[0] !== "RPS1") return { error: "malformed" };
  const [, grantId, n, expStr, sig] = parts as [string, string, string, string, string];
  if (!/^[0-9a-f-]{36}$/.test(grantId) || !/^\d{9,11}$/.test(expStr)) return { error: "malformed" };
  const expected = hmac(secret, `RPS1.${grantId}.${n}.${expStr}`);
  if (!safeEqual(expected, Buffer.from(sig, "base64url"))) return { error: "bad_signature" };
  const exp = Number(expStr);
  if (exp * 1000 < nowMs) return { error: "expired" };
  return { grantId, nonce: Buffer.from(n, "base64url"), exp };
}

/** Deterministic 6-digit PIN derived from the grant nonce (shown to the owner, stored only as lookup HMAC). */
export function derivePin(secret: string, nonce: Buffer): string {
  const h = hmac(secret, Buffer.concat([Buffer.from("pin:"), nonce]));
  return String(h.readUInt32BE(0) % 1_000_000).padStart(6, "0");
}
export function pinLookup(secret: string, locationId: string, pin: string): string {
  return hmac(secret, `pinlookup:${locationId}:${pin}`).toString("hex");
}
