import { describe, expect, it } from "vitest";
import { csvCell, directOrderBlockers, estimateShipping, ORDER_TRANSITIONS, priceConfig, requestSchema, totals, type CommerceSettings, type ConnectOption, type ConnectProduct } from "@/lib/connect";

const text = { fr: "x", en: "x" };
const product = (p: Partial<ConnectProduct> = {}): ConnectProduct => ({ id: "p1", slug: "cocoon-a", name: "A", tagline: text, description: text, status: "available", published: true, purchase_price_cents: 159000, rental_price_cents: 6900, currency: "EUR", price_indicative: false, orderable: true, stock_quantity: 5, features: [], comparison: {}, images: [], option_keys: ["logo", "kit"], ...p });
const options: ConnectOption[] = [{ id: "o1", key: "logo", name: text, description: text, purchase_price_cents: null, rental_price_cents: null }, { id: "o2", key: "kit", name: text, description: text, purchase_price_cents: 5000, rental_price_cents: 300 }];
const ready: CommerceSettings = { direct_orders_enabled: true, terms_validated: true, large_order_threshold: 5, vat_rate: 0.2, seller_complete: true, payments_ready: true };
const blockers = (p: Partial<ConnectProduct> = {}, s: Partial<CommerceSettings> = {}, qty = 1, opts: string[] = [], acquisition: "purchase" | "rental" = "purchase", extra: { country?: string; shippingCents?: number | null } = { country: "FR", shippingCents: 1000 }) => {
  const products = [product(p)], config = [{ slug: "cocoon-a", quantity: qty, options: opts }];
  return directOrderBlockers({ config, acquisition, products, priced: priceConfig(config, acquisition, products, options), settings: { ...ready, ...s }, ...extra });
};

describe("pricing", () => {
  it("adds products and options, and flags what has no price", () => {
    const r = priceConfig([{ slug: "cocoon-a", quantity: 3, options: ["kit", "logo", "kit"] }], "purchase", [product()], options);
    expect(r).toMatchObject({ subtotalCents: 3 * (159000 + 5000), hasUnpriced: true, units: 3 });
    expect(r.lines).toHaveLength(3); // a repeated option counts once
    expect(priceConfig([{ slug: "cocoon-a", quantity: 2, options: [] }], "rental", [product()], options).subtotalCents).toBe(13800);
    expect(() => priceConfig([{ slug: "nope", quantity: 1, options: [] }], "purchase", [product()], options)).toThrow();
    expect(() => priceConfig([{ slug: "cocoon-a", quantity: 1, options: ["usb"] }], "purchase", [product()], options)).toThrow();
  });
  it("rounds VAT once, on the whole amount", () => expect(totals(10003, 502, 0.2)).toEqual({ taxCents: 2101, totalCents: 12606 }));
});

describe("delivery estimate", () => {
  const rates = [{ carrier: "A", country_code: "FR", postal_prefix: "", base_cents: 10000, per_unit_cents: 1000 }, { carrier: "B", country_code: "FR", postal_prefix: "69", base_cents: 5000, per_unit_cents: 1000 }];
  it("uses the most specific rate and never invents one", () => {
    expect(estimateShipping(rates, "FR", "69 003", 2)).toEqual({ cents: 7000, carrier: "B" });
    expect(estimateShipping(rates, "FR", "75001", 1)?.carrier).toBe("A");
    expect(estimateShipping(rates, "BE", "1000", 1)).toBeNull();
    expect(estimateShipping([], "FR", "75001", 1)).toBeNull();
    expect(estimateShipping(rates, "FR", "", 1)).toBeNull();
  });
});

describe("direct order conditions", () => {
  it("allows an order only when everything is real", () => expect(blockers()).toEqual([]));
  it("lists every missing condition", () => {
    expect(blockers({ status: "concept" })).toContain("availability");
    expect(blockers({ status: "prototype" })).toContain("availability");
    expect(blockers({ orderable: false })).toContain("availability");
    expect(blockers({ price_indicative: true })).toContain("price");
    expect(blockers({ stock_quantity: null })).toContain("stock");
    expect(blockers({ stock_quantity: 1 }, {}, 2)).toContain("stock");
    expect(blockers({}, { terms_validated: false })).toContain("settings");
    expect(blockers({}, { payments_ready: false })).toContain("payment");
    expect(blockers({}, {}, 5)).toContain("large_order");
    expect(blockers({}, {}, 1, ["logo"])).toContain("options");
    expect(blockers({}, {}, 1, [], "rental")).toContain("rental");
    expect(blockers({}, {}, 1, [], "purchase", { country: "BE", shippingCents: 100 })).toEqual(["country"]);
    expect(blockers({}, {}, 1, [], "purchase", { country: "FR", shippingCents: null })).toEqual(["shipping"]);
  });
});

describe("request validation", () => {
  const base = { kind: "quote" as const, acquisition: "purchase" as const, config: [{ slug: "cocoon-a", quantity: 1, options: [] }], establishment: "Test (fictif)", contactName: "Test", email: "A@Test.ripose.ai ", consent: true as const };
  it("normalises and accepts a minimal quote request", () => expect(requestSchema.parse({ ...base, vatNumber: "fr 12 345678901" })).toMatchObject({ email: "a@test.ripose.ai", vatNumber: "FR12345678901", billing: { country: "FR" } }));
  it("refuses incomplete or inconsistent requests", () => {
    const bad = (p: object) => expect(requestSchema.safeParse({ ...base, ...p }).success).toBe(false);
    bad({ config: [] }); bad({ acquisition: null }); bad({ consent: false }); bad({ email: "x" }); bad({ vatNumber: "123" });
    bad({ config: [...base.config, ...base.config] }); bad({ config: [{ slug: "cocoon-a", quantity: 0, options: [] }] }); bad({ config: [{ slug: "cocoon-a", quantity: 501, options: [] }] });
    bad({ kind: "callback" }); bad({ kind: "contact", message: "court" });
  });
});

it("neutralises spreadsheet formulas in the export", () => {
  expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
  expect(csvCell('a,"b"')).toBe('"a,""b"""');
});
it("a card order can never be confirmed by hand", () => expect(ORDER_TRANSITIONS.pending_payment).toEqual(["cancelled"]));
