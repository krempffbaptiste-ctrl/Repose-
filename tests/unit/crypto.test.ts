import { describe, expect, it } from "vitest";
import { decrypt, encrypt, hashPassword, totp, verifyPassword, verifyTotp, base32Decode, base32Encode } from "@/server/crypto";

describe("crypto", () => {
  it("hashes and verifies passwords", async () => {
    const h = await hashPassword("Correct horse battery 9!");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("Correct horse battery 9!", h)).toBe(true);
    expect(await verifyPassword("wrong", h)).toBe(false);
    expect(await verifyPassword("x", null)).toBe(false);
  });
  it("encrypts with AES-GCM and detects tampering", () => {
    const c = encrypt("JBSWY3DPEHPK3PXP", "k".repeat(40));
    expect(decrypt(c, "k".repeat(40))).toBe("JBSWY3DPEHPK3PXP");
    expect(() => decrypt(c, "z".repeat(40))).toThrow();
  });
  it("matches RFC 6238 test vector (SHA1, T=59)", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(base32Decode(secret).toString()).toBe("12345678901234567890");
    expect(totp(secret, 59_000, 30, 8)).toBe("94287082");
    const code = totp(secret, Date.now());
    expect(verifyTotp(secret, code)).toBe(true);
    expect(verifyTotp(secret, "000000", 0, 0) && totp(secret, 0) !== "000000").toBe(false);
  });
});
