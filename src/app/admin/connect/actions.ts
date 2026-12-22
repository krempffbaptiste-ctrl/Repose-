"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/connect";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/auth";
import { captureError } from "@/server/observability";
import { ConnectError } from "@/server/connect/catalog";
import { updateOrder } from "@/server/connect/orders";
import * as A from "@/server/connect/admin";

export type FormState = { error?: string; ok?: string } | null;
/** Authorisation is checked by every function of `@/server/connect/admin` (connect.manage) and by RLS. */
async function run(fn: (userId: string) => Promise<unknown>, okKey = "connectAdmin.saved"): Promise<FormState> {
  const u = await requireUser("/admin/connect");
  const { t } = await getI18n();
  try {
    await fn(u.id);
    revalidatePath("/admin/connect", "layout");
    revalidatePath("/connect", "layout");
    return { ok: t(okKey) };
  } catch (e) {
    if (e instanceof ConnectError) return { error: t(`connectAdmin.errors.${e.code}`) };
    if (e instanceof z.ZodError) return { error: t("connectAdmin.errors.invalid") };
    void captureError(e, { kind: "action" });
    return { error: t("common.errors.generic") };
  }
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;
const on = (f: FormData, k: string) => f.get(k) === "on";
const uuid = z.string().uuid();
const bad = () => new ConnectError("invalid");
function cents(v: string): number {
  const n = Math.round(Number(v.replace(/\s/g, "").replace(",", ".")) * 100);
  if (v === "" || !Number.isFinite(n) || n < 0 || n > 100_000_000) throw bad();
  return n;
}
const optCents = (f: FormData, k: string) => (str(f, k) ? cents(str(f, k)) : null);
const text = (f: FormData, k: string, max: number, min = 0) => z.string().min(min).max(max).parse(str(f, k));
const optDate = (f: FormData, k: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().parse(opt(f, k));
const rows = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split("|").map((c) => c.trim()));

export async function saveProductAction(_: FormState, f: FormData): Promise<FormState> {
  const id = opt(f, "id");
  let saved = "";
  const r = await run(async (u) => {
    const features = rows(str(f, "features")).map(([fr, en, state]) => z.object({ fr: z.string().min(1).max(160), en: z.string().min(1).max(160), state: z.enum(["planned", "to_validate", "confirmed"]) }).parse({ fr, en, state }));
    // pictures are served by this site only (CSP img-src 'self')
    const images = rows(str(f, "images")).map(([src, fr, en]) => z.object({ src: z.string().regex(/^\/[\w/-]+\.(webp|png|jpe?g|avif)$/), alt: z.object({ fr: z.string().min(1).max(300), en: z.string().min(1).max(300) }) }).parse({ src, alt: { fr, en } }));
    saved = await A.saveProduct(u, {
      id: id && uuid.parse(id), slug: z.string().regex(/^[a-z0-9-]{3,80}$/).parse(str(f, "slug")), name: text(f, "name", 120, 2), taglineFr: text(f, "taglineFr", 200, 1), taglineEn: text(f, "taglineEn", 200, 1), descriptionFr: text(f, "descFr", 3000), descriptionEn: text(f, "descEn", 3000),
      status: z.enum(["concept", "prototype", "available", "discontinued"]).parse(str(f, "status")), published: on(f, "published"), purchaseCents: optCents(f, "purchase"), rentalCents: optCents(f, "rental"), indicative: on(f, "indicative"), orderable: on(f, "orderable"),
      stock: str(f, "stock") ? z.coerce.number().int().min(0).max(100_000).parse(str(f, "stock")) : null, features, images, optionKeys: f.getAll("option").map(String), sortOrder: z.coerce.number().int().min(0).max(9999).parse(str(f, "sortOrder") || "0"),
    });
  });
  if (r?.ok && !id) redirect(`/admin/connect/products/${saved}`);
  return r;
}
export async function saveOptionAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.saveOption(u, { id: opt(f, "id"), key: z.string().regex(/^[a-z0-9_]{2,60}$/).parse(str(f, "key")), nameFr: text(f, "nameFr", 120, 1), nameEn: text(f, "nameEn", 120, 1), descFr: text(f, "descFr", 400), descEn: text(f, "descEn", 400), purchaseCents: optCents(f, "purchase"), rentalCents: optCents(f, "rental"), published: on(f, "published") }));
}
export async function quoteStatusAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.setQuoteStatus(u, uuid.parse(str(f, "id")), z.enum(["in_review", "closed", "cancelled"]).parse(str(f, "status"))));
}
export async function sendQuoteAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => {
    const unitCents = Object.fromEntries([...f.keys()].filter((k) => k.startsWith("line_")).map((k) => { if (!str(f, k)) throw new ConnectError("price_missing"); return [uuid.parse(k.slice(5)), cents(str(f, k))]; }));
    return A.sendQuote(u, uuid.parse(str(f, "id")), { unitCents, shippingCents: cents(str(f, "shipping")), validDays: z.coerce.number().int().min(1).max(365).parse(str(f, "valid")), message: text(f, "message", 3000) || null });
  }, "connectAdmin.quotes.sent");
}
export async function orderAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => updateOrder(u, uuid.parse(str(f, "id")), { status: str(f, "status") ? z.enum(ORDER_STATUSES).parse(str(f, "status")) : undefined, note: text(f, "note", 500) || null, carrier: text(f, "carrier", 120) || null, tracking: text(f, "tracking", 120) || null, planned: optDate(f, "planned") }));
}
export async function transferAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.markTransferPaid(u, uuid.parse(str(f, "id")), text(f, "bankRef", 120, 2)));
}
export async function refundAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.refundOrder(u, uuid.parse(str(f, "id")), text(f, "reason", 300, 3)));
}
export async function unitAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.saveUnit(u, { id: opt(f, "id") && uuid.parse(str(f, "id")), customerId: uuid.parse(str(f, "customerId")), productId: uuid.parse(str(f, "productId")), label: text(f, "label", 80, 1), serial: text(f, "serial", 80) || null, site: text(f, "site", 120), room: text(f, "room", 120), status: z.enum(["in_service", "cleaning", "maintenance", "retired"]).parse(str(f, "status")), installedOn: optDate(f, "installedOn") }));
}
export async function contractAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.saveContract(u, { id: uuid.parse(str(f, "id")), status: z.enum(["draft", "active", "ended", "terminated"]).parse(str(f, "status")), startsOn: optDate(f, "startsOn"), endsOn: optDate(f, "endsOn"), terms: text(f, "terms", 4000) || null }));
}
export async function serviceUpdateAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.updateService(u, { id: uuid.parse(str(f, "id")), status: z.enum(["open", "scheduled", "in_progress", "resolved", "closed"]).parse(str(f, "status")), scheduledFor: optDate(f, "scheduledFor"), reply: text(f, "reply", 2000) || null }));
}
export async function settingsAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.saveSettings(u, { directOrders: on(f, "direct"), terms: on(f, "terms"), threshold: z.coerce.number().int().min(2).max(500).parse(str(f, "threshold")), validityDays: z.coerce.number().int().min(1).max(365).parse(str(f, "validity")), vatRate: z.coerce.number().min(0).max(50).parse(str(f, "vat").replace(",", ".")) / 100, sellerName: text(f, "sellerName", 200) || null, sellerAddress: text(f, "sellerAddress", 300) || null, sellerRegistration: text(f, "sellerRegistration", 60) || null, sellerVat: text(f, "sellerVat", 30) || null }));
}
export async function addRateAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.addRate(u, { carrier: text(f, "carrier", 120, 2), country: z.string().regex(/^[A-Z]{2}$/).parse(str(f, "country").toUpperCase()), prefix: z.string().regex(/^[A-Z0-9]{0,8}$/).parse(str(f, "prefix").toUpperCase()), baseCents: cents(str(f, "base")), perUnitCents: cents(str(f, "perUnit")) }));
}
export async function toggleRateAction(_: FormState, f: FormData): Promise<FormState> {
  return run((u) => A.toggleRate(u, uuid.parse(str(f, "id"))));
}
