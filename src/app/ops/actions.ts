"use server";
import { captureError } from "@/server/observability";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth";
import * as O from "@/server/ops";
import { AdminError } from "@/server/admin";
import { revokeGrant, staffIssueGrant } from "@/server/access";
import { setOrderStatus } from "@/server/food";
import { rateLimit } from "@/server/rate-limit";
import { getI18n } from "@/i18n/server";
import { sql } from "@/server/db";

export type FormState = { error?: string; ok?: string } | null;
const uuid = z.string().uuid();
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function fail(e: unknown): Promise<FormState> {
  const { t } = await getI18n();
  if (e instanceof AdminError) return { error: t(`ops.errors.${e.code}`) };
  if (e instanceof z.ZodError) return { error: t("ops.errors.invalid") };
  if (e instanceof Error && e.message === "forbidden") return { error: t("ops.errors.forbidden") };
  void captureError(e, { kind: "action" });
  return { error: t("ops.errors.generic") };
}

export async function checkInAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try { await O.checkIn(u.id, uuid.parse(s(f, "bookingId"))); revalidatePath("/ops"); return { ok: t("ops.desk.checkedIn") }; } catch (e) { return fail(e); }
}

/** No-smartphone / accessibility access. The PIN is returned once to the staff member and never stored in clear. */
export async function issueAccessAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  if (!(await rateLimit(`staffgrant:${u.id}`, 30, 3600))) return { error: t("common.errors.rateLimited") };
  try {
    const locationId = uuid.parse(s(f, "locationId"));
    const serviceId = uuid.parse(s(f, "serviceId"));
    const resourceId = s(f, "resourceId") ? uuid.parse(s(f, "resourceId")) : null;
    const minutes = z.coerce.number().int().min(5).max(240).parse(s(f, "minutes"));
    const reason = z.enum(["accessibility", "staff"]).parse(s(f, "reason"));
    const [svc] = await sql<{ key: string }[]>`select key from services where id = ${serviceId}`;
    if (!svc) throw new AdminError("invalid");
    const { grantKindFor } = await import("@/server/booking");
    const r = await staffIssueGrant(u.id, { locationId, serviceId, resourceId, kind: grantKindFor(svc.key), minutes, reason });
    revalidatePath("/ops");
    return { ok: t("ops.desk.issued", { pin: r.pin, minutes }) };
  } catch (e) { return fail(e); }
}

export async function revokeAccessAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try {
    const ok = await revokeGrant(u.id, uuid.parse(s(f, "grantId")), "staff_revoked");
    if (!ok) throw new AdminError("forbidden");
    revalidatePath("/ops"); return { ok: t("ops.desk.revoked") };
  } catch (e) { return fail(e); }
}

export async function toggleChecklistAction(f: FormData) {
  const u = await requireUser();
  await O.toggleChecklist(u.id, uuid.parse(s(f, "taskId")), s(f, "key").slice(0, 40)).catch(() => null);
  revalidatePath("/ops/cleaning");
}
export async function completeCleaningAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try { await O.completeCleaning(u.id, uuid.parse(s(f, "taskId")), s(f, "notes")); revalidatePath("/ops/cleaning"); return { ok: t("ops.cleaning.done") }; } catch (e) { return fail(e); }
}
export async function manualCleaningAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try { await O.createManualCleaning(u.id, uuid.parse(s(f, "locationId")), s(f, "resourceId") ? uuid.parse(s(f, "resourceId")) : null); revalidatePath("/ops/cleaning"); return { ok: t("common.actions.saved") }; } catch (e) { return fail(e); }
}

export async function createMaintenanceAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try {
    await O.createMaintenance(u.id, { locationId: uuid.parse(s(f, "locationId")), resourceId: s(f, "resourceId") ? uuid.parse(s(f, "resourceId")) : null, kind: z.enum(["preventive", "corrective"]).parse(s(f, "kind")),
      priority: z.enum(["low", "normal", "high", "critical"]).parse(s(f, "priority")), title: z.string().min(2).max(160).parse(s(f, "title")), description: s(f, "description").slice(0, 2000) });
    revalidatePath("/ops/maintenance"); return { ok: t("common.actions.saved") };
  } catch (e) { return fail(e); }
}
export async function maintenanceStatusAction(f: FormData) {
  const u = await requireUser();
  await O.setMaintenanceStatus(u.id, uuid.parse(s(f, "taskId")), s(f, "status")).catch(() => null);
  revalidatePath("/ops/maintenance");
}
export async function resourceOpsStatusAction(f: FormData) {
  const u = await requireUser();
  const { setResourceStatus } = await import("@/server/admin");
  await setResourceStatus(u.id, uuid.parse(s(f, "resourceId")), s(f, "status") === "out_of_service" ? "out_of_service" : "available").catch(() => null);
  revalidatePath("/ops/maintenance");
}
export async function partAction(f: FormData) {
  const u = await requireUser();
  await O.adjustPart(u.id, uuid.parse(s(f, "partId")), Number(s(f, "delta"))).catch(() => null);
  revalidatePath("/ops/maintenance");
}

export async function incidentAction(f: FormData) {
  const u = await requireUser();
  await O.updateIncident(u.id, uuid.parse(s(f, "id")), s(f, "op") === "resolve" ? "resolve" : "acknowledge").catch(() => null);
  revalidatePath("/ops/incidents");
}

export async function orderStatusAction(f: FormData) {
  const u = await requireUser();
  const st = z.enum(["preparing", "ready", "collected", "cancelled"]).safeParse(s(f, "status"));
  if (st.success) await setOrderStatus(u.id, uuid.parse(s(f, "orderId")), st.data);
  revalidatePath("/ops/kitchen");
}

export async function simulateScanAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const { t } = await getI18n();
  try {
    const token = s(f, "token").slice(0, 500);
    const pin = s(f, "pin").replace(/\D/g, "").slice(0, 6);
    if (!token && !pin) throw new AdminError("invalid");
    const r = await O.simulateReader(u.id, uuid.parse(s(f, "deviceId")), token ? { token } : { pin });
    revalidatePath("/ops/devices");
    const label = t("ops.devices.result", { result: t(`ops.devices.results.${r.result}`) });
    return r.result === "granted" ? { ok: label } : { error: label };
  } catch (e) { return fail(e); }
}
