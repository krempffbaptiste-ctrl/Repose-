import { describe, expect, it } from "vitest";
import { buildEvent, scrub, scrubPath } from "@/server/observability";

describe("error report scrubbing", () => {
  it("removes personal data and credentials", () => {
    const s = scrub("user camille@example.com used RPS1.abc.def.123.sig with PIN 123456 card 4242 4242 4242 4242 key sk_live_abcDEF Bearer eyJhbGciOi");
    for (const leak of ["camille@example.com", "RPS1.abc", "123456", "4242 4242", "sk_live_abcDEF", "eyJhbGciOi"]) expect(s).not.toContain(leak);
  });
  it("drops query strings and ids from paths", () => {
    expect(scrubPath("/account/bookings/7584a271-ea92-4ee3-9afb-f626ac3cde99?token=secret")).toBe("/account/bookings/[id]");
  });
  it("never attaches a user or request body", () => {
    const e = buildEvent(new Error("failed for a@b.co"), { path: "/x?y=1", method: "POST" });
    expect(e.exception.values[0]!.value).toBe("failed for [email]");
    expect(e).not.toHaveProperty("user");
    expect(JSON.stringify(e)).not.toContain("y=1");
  });
});
