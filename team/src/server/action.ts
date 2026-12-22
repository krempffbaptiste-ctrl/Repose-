import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser, type CurrentUser } from "./auth";
import { DomainError, errorCode } from "./errors";
import { getI18n } from "@/i18n/server";
import { hasKey, type Key, type Params } from "@/i18n";
import type { ActionState } from "@/lib/action-state";
import { isIsoDate } from "@/lib/time";

type Outcome = Key | { key: Key; params?: Params; secret?: string | null; secretLabel?: Key } | void;
export async function errorState(e: unknown): Promise<ActionState> {
  const { t } = await getI18n();
  const code = e instanceof z.ZodError ? "invalid" : errorCode(e);
  if (!code) throw e;
  return { error: t(hasKey(`err.${code}`) ? (`err.${code}` as Key) : "err.invalid") };
}
export async function outcome(r: Outcome): Promise<ActionState> {
  const { t } = await getI18n();
  if (!r) return { ok: t("ui.saved") };
  if (typeof r === "string") return { ok: t(r) };
  return { ok: t(r.key, r.params), ...(r.secret ? { data: { secret: r.secret, secretLabel: t(r.secretLabel ?? "ui.secret_once") } } : {}) };
}
/**
 * Wrapper of every signed-in server action: authentication (with MFA enrolment enforced), validation of the
 * submitted fields, business errors turned into messages. Authorisation itself lives in the domain modules and RLS.
 */
export async function act<S extends z.ZodType>(fd: FormData, schema: S, fn: (u: CurrentUser, v: z.infer<S>, fd: FormData) => Promise<Outcome>): Promise<ActionState> {
  const u = await requireUser();
  try {
    const v = schema.parse(Object.fromEntries([...fd.entries()].filter(([k]) => !k.startsWith("$"))));
    const state = await outcome(await fn(u, v, fd));
    revalidatePath("/", "layout");
    return state;
  } catch (e) { return errorState(e); }
}

// field helpers
export const id = z.uuid();
export const text = (max: number, min = 1) => z.string().trim().min(min).max(max);
export const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);
export const optId = z.union([z.uuid(), z.literal("")]).optional().transform((v) => v || null);
export const date = z.string().refine(isIsoDate);
export const optDate = z.union([date, z.literal("")]).optional().transform((v) => v || null);
export const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const bool = z.string().optional().transform((v) => v === "on" || v === "true");
export const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);
export const email = z.email().max(200).transform((v) => v.toLowerCase());
export const optEmail = z.union([z.email().max(200), z.literal("")]).optional().transform((v) => v?.toLowerCase() || null);
export { DomainError };
