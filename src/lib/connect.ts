/**
 * RIPOSE CONNECT — pure commerce rules shared by the server and the configurator.
 * The browser only uses them to show an estimate: the server always recomputes from the database.
 */
import { z } from "zod";

export type I18nText = { fr: string; en: string };
export type FeatureState = "planned" | "to_validate" | "confirmed";
export type ProductStatus = "concept" | "prototype" | "available" | "discontinued";
export type Acquisition = "purchase" | "rental";
export type ConnectProduct = {
  id: string; slug: string; name: string; tagline: I18nText; description: I18nText; status: ProductStatus; published: boolean;
  purchase_price_cents: number | null; rental_price_cents: number | null; currency: string; price_indicative: boolean; orderable: boolean; stock_quantity: number | null;
  features: (I18nText & { state: FeatureState })[]; comparison: Record<string, I18nText>; images: { src: string; alt: I18nText }[]; option_keys: string[];
};
export type ConnectOption = { id: string; key: string; name: I18nText; description: I18nText; purchase_price_cents: number | null; rental_price_cents: number | null };

export const COMPARISON_KEYS = ["use", "privacy", "light", "audio", "connected", "custom", "support"] as const;
export const SEGMENTS = ["company", "university", "public", "health", "mobility", "other"] as const;
export type Segment = (typeof SEGMENTS)[number];
export const DELIVERY_TYPES = ["premises", "campus", "other_address"] as const;
export const COLOURS = ["navy", "sky", "ivory", "to_define"] as const;
/** ZZ = another country (ISO 3166 user-assigned code). */
export const COUNTRIES = ["FR", "BE", "LU", "CH", "DE", "IT", "ES", "NL", "ZZ"] as const;
export const MAX_UNITS = 500;

export type ConfigLine = { slug: string; quantity: number; options: string[] };
export type PricedLine = { productId: string; optionId: string | null; label: I18nText; quantity: number; unitCents: number | null };
export type Priced = { lines: PricedLine[]; subtotalCents: number; hasUnpriced: boolean; units: number; currency: string };

const unit = (o: { purchase_price_cents: number | null; rental_price_cents: number | null }, a: Acquisition) => (a === "purchase" ? o.purchase_price_cents : o.rental_price_cents);

/** Price a configuration (excl. VAT; per month for rentals). Unknown products/options throw. */
export function priceConfig(config: ConfigLine[], acquisition: Acquisition, products: ConnectProduct[], options: ConnectOption[]): Priced {
  const out: Priced = { lines: [], subtotalCents: 0, hasUnpriced: false, units: 0, currency: "EUR" };
  const add = (l: PricedLine) => {
    out.lines.push(l);
    if (l.unitCents === null) out.hasUnpriced = true;
    else out.subtotalCents += l.unitCents * l.quantity;
  };
  for (const c of config) {
    const p = products.find((x) => x.slug === c.slug && x.status !== "discontinued");
    if (!p) throw new Error("unknown_product");
    out.currency = p.currency.trim();
    out.units += c.quantity;
    add({ productId: p.id, optionId: null, label: { fr: p.name, en: p.name }, quantity: c.quantity, unitCents: unit(p, acquisition) });
    for (const key of new Set(c.options)) {
      const o = options.find((x) => x.key === key);
      if (!o || !p.option_keys.includes(key)) throw new Error("unknown_option");
      add({ productId: p.id, optionId: o.id, label: o.name, quantity: c.quantity, unitCents: unit(o, acquisition) });
    }
  }
  return out;
}

export type ShippingRate = { carrier: string; country_code: string; postal_prefix: string; base_cents: number; per_unit_cents: number };
/** Delivery estimate from configured carrier rates (longest matching postal prefix, then cheapest). null = quoted by the team. */
export function estimateShipping(rates: ShippingRate[], country: string, postalCode: string, units: number): { cents: number; carrier: string } | null {
  const pc = postalCode.replace(/\s/g, "").toUpperCase();
  const m = rates
    .filter((r) => r.country_code.trim() === country && pc.length > 0 && pc.startsWith(r.postal_prefix))
    .map((r) => ({ cents: r.base_cents + r.per_unit_cents * units, carrier: r.carrier, len: r.postal_prefix.length }))
    .sort((a, b) => b.len - a.len || a.cents - b.cents)[0];
  return m ? { cents: m.cents, carrier: m.carrier } : null;
}

export type CommerceSettings = { direct_orders_enabled: boolean; terms_validated: boolean; large_order_threshold: number; vat_rate: number; seller_complete: boolean; payments_ready: boolean };
export const BLOCKERS = ["availability", "price", "stock", "settings", "payment", "rental", "large_order", "options", "country", "shipping"] as const;
export type Blocker = (typeof BLOCKERS)[number];

/** Why a direct (paid) order is not possible. Empty = allowed. Enforced on the server, displayed in the UI. */
export function directOrderBlockers(i: { config: ConfigLine[]; acquisition: Acquisition; products: ConnectProduct[]; priced: Priced; settings: CommerceSettings; country?: string; shippingCents?: number | null }): Blocker[] {
  const b = new Set<Blocker>();
  for (const c of i.config) {
    const p = i.products.find((x) => x.slug === c.slug);
    if (!p || p.status !== "available" || !p.orderable) b.add("availability");
    if (p?.price_indicative) b.add("price");
    if (p?.status === "available" && (p.stock_quantity === null || p.stock_quantity < c.quantity)) b.add("stock");
  }
  if (!i.settings.direct_orders_enabled || !i.settings.terms_validated || !i.settings.seller_complete) b.add("settings");
  if (!i.settings.payments_ready) b.add("payment");
  if (i.acquisition === "rental") b.add("rental");
  if (i.priced.units >= i.settings.large_order_threshold) b.add("large_order");
  if (i.priced.hasUnpriced) b.add("options");
  if (i.country !== undefined && i.country !== "FR") b.add("country");
  if (i.shippingCents === null) b.add("shipping");
  return BLOCKERS.filter((x) => b.has(x));
}

export function totals(subtotalCents: number, shippingCents: number, vatRate: number) {
  const tax = Math.round((subtotalCents + shippingCents) * vatRate);
  return { taxCents: tax, totalCents: subtotalCents + shippingCents + tax };
}

/* ---------------------------------------------------------------- input validation */
const text = (max: number) => z.string().trim().max(max);
export const configLineSchema = z.object({ slug: z.string().regex(/^[a-z0-9-]{3,80}$/), quantity: z.number().int().min(1).max(MAX_UNITS), options: z.array(z.string().regex(/^[a-z0-9_]{2,60}$/)).max(20) });
export const configSchema = z.array(configLineSchema).min(1).max(12).refine((l) => new Set(l.map((x) => x.slug)).size === l.length, "duplicate_product");
export const addressSchema = z.object({ line1: text(200).default(""), line2: text(200).default(""), postalCode: text(12).default(""), city: text(120).default(""), country: z.string().regex(/^[A-Z]{2}$/).default("FR") });
export const deliverySchema = addressSchema.extend({
  type: z.enum(DELIVERY_TYPES).default("premises"),
  floor: text(60).default(""), access: text(300).default(""), elevator: z.enum(["yes", "no", "unknown"]).default("unknown"), parking: text(300).default(""),
  receptionContact: text(160).default(""), slots: text(300).default(""), installation: z.boolean().default(false),
});
export type Address = z.infer<typeof addressSchema>;
export type Delivery = z.infer<typeof deliverySchema>;
/** EU format check only (2-letter prefix + 2–13 alphanumerics); the number itself is verified by the team. */
export const VAT_RE = /^[A-Z]{2}[A-Z0-9]{2,13}$/;
export const requestSchema = z.object({
  kind: z.enum(["quote", "callback", "demo", "contact"]),
  acquisition: z.enum(["purchase", "rental"]).nullable().default(null),
  config: z.array(configLineSchema).max(12).default([]),
  establishment: text(160).min(2), segment: z.enum(SEGMENTS).default("company"),
  contactName: text(120).min(2), email: z.string().trim().toLowerCase().email().max(254), phone: text(30).regex(/^$|^[+0-9 ().-]{6,30}$/).default(""),
  vatNumber: z.string().trim().max(20).transform((v) => v.replace(/[\s.-]/g, "").toUpperCase()).refine((v) => v === "" || VAT_RE.test(v)).default(""),
  billing: addressSchema.prefault({}), delivery: deliverySchema.prefault({}),
  customization: text(500).default(""), message: text(4000).default(""), consent: z.literal(true),
}).superRefine((v, ctx) => {
  if (v.kind === "quote" && (!v.config.length || !v.acquisition)) ctx.addIssue({ code: "custom", path: ["config"], message: "config_required" });
  if (v.kind === "callback" && !v.phone) ctx.addIssue({ code: "custom", path: ["phone"], message: "phone_required" });
  if (v.kind === "contact" && v.message.length < 10) ctx.addIssue({ code: "custom", path: ["message"], message: "message_required" });
  if (new Set(v.config.map((x) => x.slug)).size !== v.config.length) ctx.addIssue({ code: "custom", path: ["config"], message: "duplicate_product" });
});
export type RequestInput = z.input<typeof requestSchema>;
export type RequestData = z.output<typeof requestSchema>;
export const addressComplete = (a: Partial<Address>) => Boolean(a.line1 && a.postalCode && a.city && a.country);

export const ORDER_STATUSES = ["pending_payment", "confirmed", "in_preparation", "shipped", "delivered", "installed", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Allowed manual transitions by the team (payment confirmation is never manual for card orders). */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["cancelled"], confirmed: ["in_preparation", "cancelled"], in_preparation: ["shipped", "cancelled"], shipped: ["delivered"], delivered: ["installed"], installed: [], cancelled: [],
};

/** Spreadsheet formula injection guard + CSV quoting. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",;\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
