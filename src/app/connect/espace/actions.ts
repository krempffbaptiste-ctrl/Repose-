"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addressSchema, deliverySchema, SEGMENTS, VAT_RE } from "@/lib/connect";
import { getI18n } from "@/i18n/server";
import { integrations } from "@/server/env";
import { rateLimit } from "@/server/rate-limit";
import { startPayment } from "@/server/payments";
import { runConnect } from "@/server/connect/action";
import { ConnectError } from "@/server/connect/catalog";
import { acceptQuote, claimQuote, declineQuote } from "@/server/connect/quotes";
import { ESTABLISHMENT_COOKIE, getSpace, requireConnectUser } from "@/server/connect/session";
import * as S from "@/server/connect/space";

export type FormState = { error?: string; ok?: string } | null;
const uuid = z.string().uuid();
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
async function limited(key: string, n: number) { if (!(await rateLimit(key, n, 3600))) throw new ConnectError("rate"); }
async function current() {
  const s = await getSpace();
  if (!s.current) throw new ConnectError("forbidden");
  return { userId: s.user.id, customerId: s.current.customer_id };
}

export async function switchEstablishmentAction(f: FormData) {
  await requireConnectUser("/connect/espace");
  const id = uuid.safeParse(f.get("customerId"));
  if (id.success) (await cookies()).set(ESTABLISHMENT_COOKIE, id.data, { path: "/connect", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 180 * 86400 });
  redirect("/connect/espace");
}
export async function claimAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace");
  const r = await runConnect(() => claimQuote(u.id, str(f, "reference"), str(f, "token")));
  if (r.error) return r;
  redirect("/connect/espace/devis");
}
export async function acceptQuoteAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/devis");
  let id = "";
  const r = await runConnect(async () => { id = await acceptQuote(u.id, uuid.parse(f.get("quoteId"))); });
  if (r.error) return r;
  redirect(`/connect/espace/commandes/${id}`);
}
export async function declineQuoteAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/devis");
  return runConnect(() => declineQuote(u.id, uuid.parse(f.get("quoteId"))));
}
export async function payOrderAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/commandes");
  const { t } = await getI18n();
  let url: string;
  try { url = (await startPayment(u.id, "connect_order", uuid.parse(f.get("orderId")))).redirectUrl; } catch { return { error: t("connect.errors.not_payable") }; }
  redirect(url);
}

export async function reserveAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/cocons");
  return runConnect(async () => {
    const at = new Date(str(f, "startsAt"));
    if (Number.isNaN(at.getTime())) throw new ConnectError("invalid_slot");
    await S.reserve(u.id, uuid.parse(f.get("unitId")), at);
  });
}
export async function cancelReservationAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/cocons");
  return runConnect(() => S.cancelReservation(u.id, uuid.parse(f.get("reservationId"))));
}
export async function cleaningAction(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireConnectUser("/connect/espace/cocons");
  const id = uuid.safeParse(f.get("unitId"));
  return runConnect(async () => {
    if (!id.success) throw new ConnectError("not_found");
    if (f.get("op") === "start") await S.setUnitCleaning(u.id, id.data);
    else await S.logCleaning(u.id, id.data, null);
  });
}
export async function serviceAction(_: FormState, f: FormData): Promise<FormState> {
  const { t } = await getI18n();
  return runConnect(async () => {
    const c = await current();
    await limited(`connect-service:${c.userId}`, 10);
    const p = z.object({ unitId: uuid.nullable(), category: z.enum(["breakdown", "wear", "cleaning", "safety", "question"]), description: z.string().min(5).max(2000) })
      .parse({ unitId: str(f, "unitId") || null, category: str(f, "category"), description: str(f, "description") });
    return t("connect.space.maintenance.sent", { ref: await S.createService(c.userId, { customerId: c.customerId, ...p }) });
  });
}
export async function establishmentAction(_: FormState, f: FormData): Promise<FormState> {
  const { t } = await getI18n();
  return runConnect(async () => {
    const c = await current();
    const addr = (p: string) => ({ line1: str(f, `${p}Line1`), line2: str(f, `${p}Line2`), postalCode: str(f, `${p}Postal`), city: str(f, `${p}City`), country: str(f, `${p}Country`) || "FR" });
    const vat = str(f, "vatNumber").replace(/[\s.-]/g, "").toUpperCase();
    const p = z.object({ name: z.string().min(2).max(160), segment: z.enum(SEGMENTS), phone: z.string().regex(/^$|^[+0-9 ().-]{6,30}$/), vatNumber: z.string().refine((v) => !v || VAT_RE.test(v)) })
      .parse({ name: str(f, "name"), segment: str(f, "segment"), phone: str(f, "phone"), vatNumber: vat });
    const delivery = deliverySchema.parse({ ...addr("d"), type: str(f, "type") || "premises", floor: str(f, "floor"), access: str(f, "access"), elevator: str(f, "elevator") || "unknown", parking: str(f, "parking"), receptionContact: str(f, "receptionContact"), slots: str(f, "slots"), installation: false });
    await S.updateCustomer(c.userId, c.customerId, { ...p, billing: addressSchema.parse(addr("b")), delivery });
    return t("connect.space.establishment.saved");
  });
}
export async function inviteAction(_: FormState, f: FormData): Promise<FormState> {
  const { t } = await getI18n();
  return runConnect(async () => {
    const c = await current();
    await limited(`connect-invite:${c.userId}`, 20);
    const p = z.object({ email: z.string().toLowerCase().email().max(254), role: z.enum(["manager", "member"]) }).parse({ email: str(f, "email"), role: str(f, "role") });
    await S.invite(c.userId, c.customerId, p.email, p.role);
    return t(integrations.email ? "connect.space.users.sent" : "connect.space.users.sentSimulated");
  });
}
export async function removeMemberAction(_: FormState, f: FormData): Promise<FormState> {
  return runConnect(async () => { const c = await current(); await S.removeMember(c.userId, c.customerId, uuid.parse(f.get("userId"))); });
}
export async function joinAction(_: FormState, f: FormData): Promise<FormState> {
  const token = str(f, "token").slice(0, 100);
  const u = await requireConnectUser(`/connect/rejoindre?token=${encodeURIComponent(token)}`);
  let customerId = "";
  const r = await runConnect(async () => { customerId = await S.acceptInvite({ id: u.id, email: u.email }, token); });
  if (r.error) return r;
  (await cookies()).set(ESTABLISHMENT_COOKIE, customerId, { path: "/connect", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 180 * 86400 });
  redirect("/connect/espace");
}
