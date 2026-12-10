import { describe, expect, it } from "vitest";
import { applyPromo, includedTax, resolvePrice, type PriceRule } from "@/lib/pricing";

const base = (p: Partial<PriceRule>): PriceRule => ({
  id: Math.random().toString(36), service_id: "sleep", location_id: null, resource_category: null, duration_min: null,
  unit: "per_booking", amount_cents: 0, currency: "EUR", days_of_week: null, start_time: null, end_time: null,
  valid_from: null, valid_to: null, priority: 0, active: true, ...p,
});
const rules = [
  base({ id: "1h", duration_min: 60, amount_cents: 1500 }),
  base({ id: "90", duration_min: 90, amount_cents: 2300 }),
  base({ id: "8h", duration_min: 480, amount_cents: 8500 }),
  base({ id: "premium-1h", duration_min: 60, amount_cents: 1900, resource_category: "premium" }),
  base({ id: "cdg-1h", duration_min: 60, amount_cents: 1700, location_id: "cdg" }),
  base({ id: "night", duration_min: 60, amount_cents: 1200, location_id: "cdg", start_time: "23:00", end_time: "05:00", priority: 1 }),
];
const q = { serviceId: "sleep", locationId: "lyon", timeZone: "Europe/Paris", start: new Date("2026-12-10T10:00:00Z") };

describe("resolvePrice", () => {
  it("uses the simulated initial grid", () => {
    expect(resolvePrice(rules, { ...q, durationMin: 60 })?.totalCents).toBe(1500);
    expect(resolvePrice(rules, { ...q, durationMin: 90 })?.totalCents).toBe(2300);
    expect(resolvePrice(rules, { ...q, durationMin: 480 })?.totalCents).toBe(8500);
  });
  it("prefers more specific rules (category, location)", () => {
    expect(resolvePrice(rules, { ...q, durationMin: 60, category: "premium" })?.ruleId).toBe("premium-1h");
    expect(resolvePrice(rules, { ...q, locationId: "cdg", durationMin: 60 })?.ruleId).toBe("cdg-1h");
  });
  it("applies overnight time windows in the location timezone", () => {
    const night = new Date("2026-12-10T23:30:00Z"); // 00:30 Paris
    expect(resolvePrice(rules, { ...q, locationId: "cdg", durationMin: 60, start: night })?.ruleId).toBe("night");
  });
  it("returns null when no rule applies (no hard-coded fallback)", () => {
    expect(resolvePrice(rules, { ...q, durationMin: 45 })).toBeNull();
  });
  it("computes per-hour pricing", () => {
    const r = [base({ service_id: "desk", unit: "per_hour", amount_cents: 800 })];
    expect(resolvePrice(r, { ...q, serviceId: "desk", durationMin: 150 })?.totalCents).toBe(2000);
  });
  it("ignores inactive or expired rules", () => {
    const r = [base({ duration_min: 60, amount_cents: 999, valid_to: new Date("2026-01-01") }), base({ duration_min: 60, amount_cents: 1, active: false })];
    expect(resolvePrice(r, { ...q, durationMin: 60 })).toBeNull();
  });
});

describe("tax & promo", () => {
  it("extracts included VAT", () => expect(includedTax(1200, 0.2)).toBe(200));
  it("stacks member discount then promo, never negative", () => {
    expect(applyPromo(10000, { kind: "percent", value: 10 }, 10)).toEqual({ discount: 1900, total: 8100 });
    expect(applyPromo(500, { kind: "fixed", value: 900 })).toEqual({ discount: 500, total: 0 });
  });
});
