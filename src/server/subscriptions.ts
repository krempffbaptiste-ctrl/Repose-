import "server-only";
import { sql, withUser, type Tx } from "./db";
import { BookingError } from "./booking";

export async function createSubscription(userId: string, planKey: string) {
  const [plan] = await sql<{ id: string; price_cents: number; audience: string }[]>`select id, price_cents, audience from membership_plans where key = ${planKey} and active`;
  if (!plan) throw new BookingError("invalid_items");
  // replace any stale pending subscription
  await sql`update subscriptions set status = 'cancelled', cancelled_at = now() where user_id = ${userId} and status = 'pending_payment'`;
  // an unpaid renewal does not lock the customer out: it lapses and a new subscription can start
  await sql`update subscriptions set status = 'expired' where user_id = ${userId} and status = 'past_due'`;
  const active = await sql`select 1 from subscriptions where user_id = ${userId} and status = 'active'`;
  if (active.length) throw new BookingError("already_subscribed");
  const [s] = await sql<{ id: string }[]>`insert into subscriptions (user_id, plan_id, status) values (${userId}, ${plan.id}, 'pending_payment') returning id`;
  if (plan.price_cents === 0) await activateSubscriptionInTx(sql as unknown as Tx, s!.id);
  return { subscriptionId: s!.id, free: plan.price_cents === 0 };
}

/** Starts (or renews, from past_due) a paid period. Returns false if the subscription is no longer payable. */
export async function activateSubscriptionInTx(tx: Tx, subscriptionId: string): Promise<boolean> {
  const r = await tx`update subscriptions s set status = 'active', current_period_start = now(), current_period_end = now() + interval '1 month',
      credits_remaining_cents = p.monthly_credit_cents
    from membership_plans p where p.id = s.plan_id and s.id = ${subscriptionId} and s.status in ('pending_payment','past_due') returning s.id`;
  return r.length > 0;
}

/** Simple, transparent cancellation: access continues until the end of the paid period. */
export async function cancelSubscription(userId: string) {
  const r = await withUser(userId, (tx) => tx`update subscriptions set cancel_at_period_end = true, cancelled_at = now() where user_id = ${userId} and status = 'active' returning id`);
  return r.length > 0;
}
export async function resumeSubscription(userId: string) {
  const r = await withUser(userId, (tx) => tx`update subscriptions set cancel_at_period_end = false, cancelled_at = null where user_id = ${userId} and status = 'active' returning id`);
  return r.length > 0;
}

/** Renewal/expiry tick (called by /api/cron/tick). Real recurring billing requires Stripe Billing (see docs). */
export async function processSubscriptionPeriods() {
  await sql`update subscriptions set status = 'expired' where status = 'active' and current_period_end < now() and cancel_at_period_end`;
  await sql`update subscriptions set status = 'past_due' where status = 'active' and current_period_end < now() and not cancel_at_period_end`;
  // 7-day grace period for renewal, then the subscription lapses
  await sql`update subscriptions set status = 'expired' where status = 'past_due' and current_period_end < now() - interval '7 days'`;
}

/** Use one included access from the active plan quota, if any. Returns the usage id when consumed, else null. */
export async function consumeIncludedAccess(userId: string, kind: string): Promise<string | null> {
  return sql.begin(async (tx) => {
    const [s] = await tx<{ id: string; included_access: Record<string, { per_month: number }>; current_period_start: Date }[]>`
      select s.id, p.included_access, s.current_period_start from subscriptions s join membership_plans p on p.id = s.plan_id
      where s.user_id = ${userId} and s.status = 'active' and s.current_period_end > now() for update of s`;
    const quota = s?.included_access?.[kind]?.per_month;
    if (!s || !quota) return null;
    const [{ used }] = (await tx<{ used: number }[]>`select count(*)::int as used from subscription_usage where subscription_id = ${s.id} and access_kind = ${kind} and period_start = ${s.current_period_start}`) as unknown as [{ used: number }];
    if (used >= quota) return null;
    const [u] = await tx<{ id: string }[]>`insert into subscription_usage (subscription_id, access_kind, period_start) values (${s.id}, ${kind}, ${s.current_period_start}) returning id`;
    return u!.id;
  }) as Promise<string | null>;
}

/** Tie consumed quota to the booking so expiry/cancellation can give it back. */
export async function linkIncludedAccess(usageIds: string[], bookingId: string) {
  if (usageIds.length) await sql`update subscription_usage set booking_id = ${bookingId} where id = any(${usageIds}::uuid[])`;
}

/** Give back included accesses consumed for a booking that could not be created. */
export async function releaseIncludedAccess(usageIds: string[]) {
  if (usageIds.length) await sql`delete from subscription_usage where id = any(${usageIds}::uuid[])`;
}
