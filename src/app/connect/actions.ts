"use server";
import { redirect } from "next/navigation";
import { requestSchema, type RequestInput } from "@/lib/connect";
import { getI18n } from "@/i18n/server";
import { clientFingerprint, getCurrentUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { startPayment } from "@/server/payments";
import { ConnectError } from "@/server/connect/catalog";
import { submitRequest } from "@/server/connect/quotes";
import { placeDirectOrder } from "@/server/connect/orders";

export type RequestState = { error?: string; ok?: string; fields?: string[] } | null;

/** Human names of the invalid fields, so the message says exactly what to correct. */
async function invalid(paths: string[]): Promise<RequestState> {
  const { t } = await getI18n();
  const LABEL: Record<string, string> = { config: "quote.quantity", establishment: "form.establishment", contactName: "form.contactName", email: "form.email", phone: "form.phone", vatNumber: "form.vat", message: "form.message", billing: "form.billing", delivery: "form.delivery" };
  const fields = [...new Set(paths)];
  const names = fields.filter((p) => LABEL[p]).map((p) => t(`connect.${LABEL[p]}`));
  return { error: `${t("connect.errors.invalid")}${names.length ? ` (${names.join(", ")})` : ""}`, fields };
}
async function errorState(e: unknown): Promise<RequestState> {
  const { t } = await getI18n();
  if (e instanceof ConnectError) return { error: t(`connect.errors.${e.code}`) };
  console.error("connect request failed", e instanceof Error ? e.message : "unknown");
  return { error: t("connect.errors.generic") };
}

async function send(input: RequestInput, honeypot: unknown): Promise<RequestState> {
  const { t } = await getI18n();
  if (honeypot) return { error: t("connect.errors.generic") };
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues.map((i) => String(i.path[0] ?? "")));
  const { ip } = await clientFingerprint();
  if (!(await rateLimit(`connect-request:ip:${ip}`, 20, 3600)) || !(await rateLimit(`connect-request:email:${parsed.data.email}`, 6, 3600))) return { error: t("connect.errors.rate") };
  let path: string;
  try { path = (await submitRequest(parsed.data, (await getCurrentUser())?.id ?? null)).path; } catch (e) { return errorState(e); }
  redirect(`${path}&envoye=1`);
}

/** Configurator: the browser sends the configuration only; prices are recomputed on the server. */
export async function submitConfigurationAction(input: RequestInput & { website?: string }): Promise<RequestState> {
  const { website, ...rest } = input ?? {};
  if (rest.kind !== "quote" && rest.kind !== "callback") return invalid([]);
  return send(rest, website);
}

/** Short forms (quote, contact, demo, call-back). */
export async function requestAction(_: RequestState, f: FormData): Promise<RequestState> {
  const s = (k: string) => String(f.get(k) ?? "");
  const config = [...f.keys()].filter((k) => k.startsWith("qty_")).map((k) => ({ slug: k.slice(4), quantity: Math.trunc(Number(f.get(k))) || 0, options: [] })).filter((l) => l.quantity > 0);
  const kind = s("kind") as RequestInput["kind"];
  return send({ kind, acquisition: kind === "quote" ? (s("acquisition") as "purchase" | "rental") : null, config: kind === "quote" ? config : [], establishment: s("establishment"), segment: (s("segment") || "company") as RequestInput["segment"], contactName: s("contactName"), email: s("email"), phone: s("phone"), message: s("message"), consent: (f.get("consent") === "on") as true }, f.get("website"));
}

/** Direct paid order. Refused by the server unless product, stock, price, terms, carrier and payment are all real. */
export async function placeOrderAction(input: RequestInput): Promise<RequestState> {
  const { t } = await getI18n();
  const user = await getCurrentUser();
  if (!user) redirect(`/connect/connexion?next=${encodeURIComponent("/connect/configurateur")}`);
  const parsed = requestSchema.safeParse({ ...input, kind: "quote" });
  if (!parsed.success) return invalid(parsed.error.issues.map((i) => String(i.path[0] ?? "")));
  if (!(await rateLimit(`connect-order:${user.id}`, 10, 3600))) return { error: t("connect.errors.rate") };
  let id: string;
  try { id = await placeDirectOrder(user.id, parsed.data); } catch (e) { return errorState(e); }
  let url = `/connect/espace/commandes/${id}`;
  // the order is stored either way: if the payment page cannot open, the buyer retries from the order page
  try { url = (await startPayment(user.id, "connect_order", id)).redirectUrl; } catch (e) { console.error("connect payment start failed", e instanceof Error ? e.message : "unknown"); }
  redirect(url);
}
