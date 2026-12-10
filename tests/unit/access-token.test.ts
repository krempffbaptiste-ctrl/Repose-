import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { derivePin, signAccessToken, verifyAccessToken } from "@/server/access-token";

const secret = "test-secret-0123456789abcdef0123456789";
const gid = "6f1c2e8a-1b2c-4d5e-8f90-123456789abc";

describe("access tokens", () => {
  it("round-trips a valid token", () => {
    const nonce = randomBytes(16);
    const t = signAccessToken(secret, gid, nonce, 60);
    const r = verifyAccessToken(secret, t);
    expect("error" in r).toBe(false);
    if (!("error" in r)) { expect(r.grantId).toBe(gid); expect(r.nonce.equals(nonce)).toBe(true); }
  });
  it("rejects expired tokens", () => {
    const t = signAccessToken(secret, gid, randomBytes(16), 60, Date.now() - 120_000);
    expect(verifyAccessToken(secret, t)).toEqual({ error: "expired" });
  });
  it("rejects tampered tokens and wrong secrets", () => {
    const t = signAccessToken(secret, gid, randomBytes(16), 60);
    const tampered = t.replace(gid, "6f1c2e8a-1b2c-4d5e-8f90-123456789abd");
    expect(verifyAccessToken(secret, tampered)).toEqual({ error: "bad_signature" });
    expect(verifyAccessToken("other-secret-0123456789abcdef012345", t)).toEqual({ error: "bad_signature" });
    expect(verifyAccessToken(secret, "garbage")).toEqual({ error: "malformed" });
  });
  it("derives stable 6-digit PINs", () => {
    const n = randomBytes(16);
    expect(derivePin(secret, n)).toMatch(/^\d{6}$/);
    expect(derivePin(secret, n)).toBe(derivePin(secret, n));
  });
});
