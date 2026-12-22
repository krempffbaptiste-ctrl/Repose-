import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getI18n } from "@/i18n/server";
import { ConnectError } from "./catalog";

/** Runs a space action and turns expected errors into a translated message. Never leaks internal errors. */
export async function runConnect(fn: () => Promise<string | void>): Promise<{ ok?: string; error?: string }> {
  const { t } = await getI18n();
  try {
    const ok = await fn();
    revalidatePath("/connect", "layout");
    return { ok: ok || undefined };
  } catch (e) {
    if (e instanceof ConnectError) return { error: t(`connect.errors.${e.code}`) };
    if (e instanceof ZodError) return { error: t("connect.errors.invalid") };
    console.error("connect action failed", e instanceof Error ? e.message : "unknown");
    return { error: t("connect.errors.generic") };
  }
}
