"use server";
import { captureError } from "@/server/observability";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth";
import * as A from "@/server/admin";
import { getI18n } from "@/i18n/server";

export type FormState = { error?: string; ok?: string } | null;

async function run(fn: () => Promise<unknown>, okKey: string, path: string): Promise<FormState> {
  const { t } = await getI18n();
  try {
    await fn();
    revalidatePath(path);
    return { ok: t(okKey) };
  } catch (e) {
    if (e instanceof A.AdminError) return { error: t(`admin.errors.${e.code}`) };
    if (e instanceof z.ZodError) return { error: t("admin.errors.invalid") };
    void captureError(e, { kind: "action" });
    return { error: t("common.errors.generic") };
  }
}
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;
const uuid = z.string().uuid();
const toCents = (v: string) => { const n = Math.round(Number(v.replace(",", ".")) * 100); if (!Number.isFinite(n) || n < 0) throw new A.AdminError("invalid"); return n; };

/* locations */
const locSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{3,60}$/), name: z.string().min(2).max(120), kind: z.enum(["airport", "train_station", "campus", "mall", "hotel", "highway_rest_area", "city_center", "corporate_site", "parking"]), tier: z.enum(["signature", "essentiel"]),
  status: z.enum(["open", "preparing", "partner", "demo"]), organizationId: uuid, countryCode: z.string().regex(/^[A-Z]{2}$/), city: z.string().min(1).max(80), address: z.string().min(3).max(200),
  lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180), timezone: z.string().max(64), currency: z.string().regex(/^[A-Z]{3}$/), vatRate: z.coerce.number().min(0).max(0.5),
});
export async function createLocationAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  let id = "";
  const r = await run(async () => {
    const p = locSchema.parse({ slug: str(f, "slug"), name: str(f, "name"), kind: str(f, "kind"), tier: str(f, "tier") || "signature", status: str(f, "status"), organizationId: str(f, "organizationId"), countryCode: str(f, "countryCode").toUpperCase(), city: str(f, "city"), address: str(f, "address"), lat: str(f, "lat"), lng: str(f, "lng"), timezone: str(f, "timezone"), currency: str(f, "currency").toUpperCase(), vatRate: str(f, "vatRate") });
    try { new Intl.DateTimeFormat("en", { timeZone: p.timezone }); } catch { throw new A.AdminError("invalid"); }
    id = await A.createLocation(u.id, { ...p, isDemo: f.get("isDemo") === "on" || p.status === "demo", postalCode: opt(f, "postalCode"), descriptionFr: str(f, "descFr").slice(0, 2000), descriptionEn: str(f, "descEn").slice(0, 2000), supportPhone: opt(f, "phone"), confirmOpen: f.get("confirmOpen") === "on" });
  }, "admin.locations.created", "/admin/locations");
  if (r?.ok) redirect(`/admin/locations/${id}?created=1`);
  return r;
}

const hoursSchema = z.record(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]), z.array(z.tuple([z.string().regex(/^\d{2}:\d{2}$/), z.string().regex(/^\d{2}:\d{2}$/)])).max(4));
export async function updateLocationAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const id = uuid.parse(str(f, "id"));
  return run(async () => {
    let hours: Record<string, [string, string][]>;
    try { hours = hoursSchema.parse(JSON.parse(str(f, "hours"))) as Record<string, [string, string][]>; } catch { throw new A.AdminError("invalid"); }
    const status = z.enum(["open", "preparing", "partner", "demo"]).parse(str(f, "status"));
    await A.updateLocation(u.id, id, { status, isDemo: f.get("isDemo") === "on" || status === "demo", confirmOpen: f.get("confirmOpen") === "on", name: z.string().min(2).max(120).parse(str(f, "name")), address: z.string().min(3).max(200).parse(str(f, "address")), supportPhone: opt(f, "phone"), descriptionFr: str(f, "descFr").slice(0, 2000), descriptionEn: str(f, "descEn").slice(0, 2000), openingHours: hours });
  }, "admin.locations.saved", `/admin/locations/${id}`);
}

export async function toggleServiceAction(f: FormData) {
  const u = await requireUser();
  const loc = uuid.parse(str(f, "locationId"));
  await A.setLocationService(u.id, loc, uuid.parse(str(f, "serviceId")), f.get("active") === "1").catch(() => null);
  revalidatePath(`/admin/locations/${loc}`);
}

export async function createResourceAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const loc = uuid.parse(str(f, "locationId"));
  return run(async () => {
    const p = z.object({ serviceId: uuid, code: z.string().regex(/^[A-Za-z0-9-]{1,20}$/), name: z.string().min(1).max(80), category: z.string().regex(/^[a-zA-Z_]{1,30}$/), capacity: z.coerce.number().int().min(1).max(200) })
      .parse({ serviceId: str(f, "serviceId"), code: str(f, "code"), name: str(f, "name"), category: str(f, "category") || "standard", capacity: str(f, "capacity") || "1" });
    const buf = str(f, "buffer") ? z.coerce.number().int().min(0).max(240).parse(str(f, "buffer")) : null;
    await A.createResource(u.id, { locationId: loc, ...p, accessible: f.get("accessible") === "on", cleaningBufferMin: buf });
  }, "admin.locations.resourceCreated", `/admin/locations/${loc}`);
}

export async function resourceStatusAction(f: FormData) {
  const u = await requireUser();
  await A.setResourceStatus(u.id, uuid.parse(str(f, "resourceId")), str(f, "status")).catch(() => null);
  revalidatePath(str(f, "back").startsWith("/") ? str(f, "back") : "/admin/locations");
}

/* prices */
export async function createPriceRuleAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(async () => {
    const days = str(f, "days") ? str(f, "days").split(",").map((d) => z.coerce.number().int().min(1).max(7).parse(d.trim())) : null;
    const time = z.string().regex(/^\d{2}:\d{2}$/).nullable();
    await A.createPriceRule(u.id, {
      serviceId: uuid.parse(str(f, "serviceId")), locationId: opt(f, "locationId") ? uuid.parse(str(f, "locationId")) : null,
      category: opt(f, "category"), durationMin: str(f, "duration") ? z.coerce.number().int().min(1).max(1440).parse(str(f, "duration")) : null,
      unit: z.enum(["per_booking", "per_hour", "per_unit"]).parse(str(f, "unit")), amountCents: toCents(str(f, "amount")), currency: z.string().regex(/^[A-Z]{3}$/).parse(str(f, "currency").toUpperCase() || "EUR"),
      days, startTime: time.parse(opt(f, "start")), endTime: time.parse(opt(f, "end")), priority: z.coerce.number().int().min(0).max(100).parse(str(f, "priority") || "0"),
    });
  }, "admin.catalog.created", "/admin/catalog");
}
export async function deactivatePriceRuleAction(f: FormData) {
  const u = await requireUser();
  await A.deactivatePriceRule(u.id, uuid.parse(str(f, "id"))).catch(() => null);
  revalidatePath("/admin/catalog");
}

/* promos & plans */
export async function createPromoAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(async () => {
    const kind = z.enum(["percent", "fixed"]).parse(str(f, "kind"));
    const value = z.coerce.number().int().min(1).max(kind === "percent" ? 100 : 1_000_000).parse(str(f, "value"));
    await A.createPromo(u.id, { code: z.string().regex(/^[A-Za-z0-9_-]{3,30}$/).parse(str(f, "code")).toUpperCase(), kind, value,
      maxRedemptions: str(f, "max") ? z.coerce.number().int().min(1).parse(str(f, "max")) : null, validTo: str(f, "validTo") ? new Date(`${str(f, "validTo")}T23:59:59Z`) : null,
      universes: str(f, "universes") ? str(f, "universes").split(",").map((x) => x.trim()).filter(Boolean) : null });
  }, "admin.promos.created", "/admin/promos");
}
export async function togglePromoAction(f: FormData) {
  const u = await requireUser();
  await A.togglePromo(u.id, uuid.parse(str(f, "id")), f.get("active") === "1").catch(() => null);
  revalidatePath("/admin/promos");
}
export async function updatePlanAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(async () => {
    const n = (k: string, max: number) => z.coerce.number().int().min(0).max(max).parse(str(f, k));
    await A.updatePlan(u.id, uuid.parse(str(f, "id")), { priceCents: n("price", 10_000_000), monthlyCreditCents: n("credit", 10_000_000), discountPct: n("discount", 100), isHypothesis: f.get("hypothesis") === "on", active: f.get("active") === "on" });
  }, "admin.plans.saved", "/admin/plans");
}

/* users */
export async function grantRoleAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(async () => {
    const scope = str(f, "scope"); // "" | "loc:<id>" | "org:<id>"
    await A.grantRole(u.id, { userId: uuid.parse(str(f, "userId")), role: z.string().regex(/^[a-z_]{2,40}$/).parse(str(f, "role")),
      locationId: scope.startsWith("loc:") ? uuid.parse(scope.slice(4)) : null, organizationId: scope.startsWith("org:") ? uuid.parse(scope.slice(4)) : null });
  }, "admin.users.granted", "/admin/users");
}
export async function revokeRoleAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(() => A.revokeRole(u.id, uuid.parse(str(f, "assignmentId"))), "admin.users.revoked", "/admin/users");
}
export async function userStatusAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(() => A.setUserStatus(u.id, uuid.parse(str(f, "userId")), str(f, "status") === "suspended" ? "suspended" : "active"), "common.actions.saved", "/admin/users");
}

/* finance & costs */
export async function refundAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(() => A.adminRefund(u.id, uuid.parse(str(f, "paymentId")), z.coerce.number().int().min(1).parse(str(f, "amount")), str(f, "reason")), "admin.finance.done", "/admin/finance");
}
export async function addCostAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  return run(() => A.addCostEntry(u.id, { locationId: uuid.parse(str(f, "locationId")), month: z.string().regex(/^\d{4}-\d{2}$/).parse(str(f, "month")),
    category: z.enum(["rent", "staff", "energy", "cleaning", "maintenance", "consumables", "other"]).parse(str(f, "category")), amountCents: z.coerce.number().int().min(0).max(1e9).parse(str(f, "amount")), currency: z.string().regex(/^[A-Z]{3}$/).parse(str(f, "currency") || "EUR") }), "admin.costs.added", "/admin/costs");
}

/* network */
export async function applicationStatusAction(f: FormData) {
  const u = await requireUser();
  await A.setApplicationStatus(u.id, uuid.parse(str(f, "id")), z.enum(["new", "reviewing", "accepted", "rejected"]).parse(str(f, "status"))).catch(() => null);
  revalidatePath("/admin/applications");
}

/* practitioners — delegated to the health module (fork-owned src/server/practitioners.ts) */
export async function verifyPractitionerAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try {
    const { verifyPractitioner } = await import("@/server/practitioners");
    await verifyPractitioner(u.id, uuid.parse(str(f, "practitionerId")), str(f, "decision") === "verified" ? "verified" : "rejected", str(f, "note").slice(0, 500) || undefined);
    revalidatePath("/admin/practitioners");
    return { ok: t("common.actions.saved") };
  } catch (e) {
    void captureError(e, { kind: "action" });
    return { error: t("admin.errors.forbidden") };
  }
}
