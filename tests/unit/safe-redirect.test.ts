import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-redirect";

describe("safeNext (open-redirect protection)", () => {
  it("keeps same-origin paths with query and hash", () => {
    expect(safeNext("/account/bookings?x=1#top")).toBe("/account/bookings?x=1#top");
    expect(safeNext("/book", "/")).toBe("/book");
  });
  it.each(["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "javascript:alert(1)", "/a\nb", "", "evil", "/%09/evil.com"])("rejects %j", (bad) => {
    const r = safeNext(bad);
    expect(r === "/account" || (r.startsWith("/") && !r.startsWith("//"))).toBe(true);
    expect(new URL(r, "https://ripose.ai").origin).toBe("https://ripose.ai");
  });
  it("falls back for non-strings", () => {
    expect(safeNext(null)).toBe("/account");
    expect(safeNext(42, "/book")).toBe("/book");
  });
});
