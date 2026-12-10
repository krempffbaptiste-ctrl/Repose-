"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, clientFingerprint, requireUser } from "@/server/auth";
import { sql } from "@/server/db";
import { rateLimit } from "@/server/rate-limit";
import { parseIntent } from "@/server/ai/provider";
import { buildPlan, type Plan } from "@/server/ai/planner";
import { readCart, writeCart, parseItem, type CartItem } from "@/server/cart";

export type PlanState = { plan?: Plan; provider?: "local" | "anthropic"; error?: "rateLimited" | "noNeeds" | "noLocation" | "empty"; medical?: boolean } | null;

export async function planAction(_: PlanState, form: FormData): Promise<PlanState> {
  const text = String(form.get("q") ?? "").trim().slice(0, 1000);
  if (!text) return { error: "empty" };
  const user = await getCurrentUser();
  const { ipHash } = await clientFingerprint();
  if (!(await rateLimit(`ai:${user?.id ?? ipHash}`, 20, 600))) return { error: "rateLimited" };
  let consented = false;
  if (user) {
    const [c] = await sql<{ granted: boolean }[]>`select granted from consent_records where user_id = ${user.id} and purpose = 'ai_assistant' order by created_at desc limit 1`;
    consented = c?.granted ?? false;
  }
  const { intent, provider } = await parseIntent(text, { consented });
  if (!intent.needs.length) return { error: intent.medical ? undefined : "noNeeds", medical: intent.medical, provider };
  const slug = String(form.get("location") ?? "") || null;
  const plan = await buildPlan(intent, slug && /^[a-z0-9-]{1,80}$/.test(slug) ? slug : null, new Date(), text);
  if (!plan) return { error: "noLocation", provider };
  return { plan, provider, medical: intent.medical };
}

const confirmSchema = z.object({ locationId: z.string().uuid(), items: z.array(z.unknown()).min(1).max(10) });

/** Explicit confirmation: bookable steps go to the cart; checkout re-validates availability and prices server-side. */
export async function confirmPlanAction(form: FormData) {
  await requireUser("/ai");
  const parsed = confirmSchema.safeParse(JSON.parse(String(form.get("payload") ?? "{}")));
  if (!parsed.success) redirect("/ai");
  const items = parsed.data.items.map(parseItem).filter((x): x is CartItem => !!x);
  if (!items.length) redirect("/ai");
  const cart = await readCart();
  const base = cart && cart.locationId === parsed.data.locationId ? cart.items : [];
  await writeCart({ locationId: parsed.data.locationId, items: [...base, ...items].slice(0, 10) });
  redirect("/book/cart?added=1");
}
