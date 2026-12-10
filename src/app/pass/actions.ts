"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth";
import { createSubscription } from "@/server/subscriptions";
import { startPayment } from "@/server/payments";
import { BookingError } from "@/server/booking";
import { audit } from "@/server/audit";
import { rateLimit } from "@/server/rate-limit";

export async function subscribeAction(form: FormData) {
  const planKey = String(form.get("plan") ?? "").slice(0, 40);
  const u = await requireUser(`/pass#plan-${encodeURIComponent(planKey)}`);
  if (!(await rateLimit(`subscribe:${u.id}`, 10, 600))) redirect("/pass?error=generic");
  let target: string;
  try {
    const sub = await createSubscription(u.id, planKey);
    await audit({ actorId: u.id, action: "subscription.create", entity: "subscription", entityId: sub.subscriptionId, metadata: { planKey } });
    target = sub.free ? "/pass?activated=1" : (await startPayment(u.id, "subscription", sub.subscriptionId)).redirectUrl;
  } catch (e) {
    const code = e instanceof BookingError && ["already_subscribed", "invalid_items"].includes(e.code) ? e.code : "generic";
    if (code === "generic") console.error(e);
    redirect(`/pass?error=${code}`);
  }
  redirect(target);
}
