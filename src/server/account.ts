import "server-only";
import { withUser } from "./db";

export type BookingListRow = { id: string; reference: string; status: string; total_cents: number; currency: string; location_name: string; timezone: string; first_start: Date | null; last_end: Date | null; services: string[]; created_at: Date };

export async function myBookings(userId: string) {
  return withUser(userId, (tx) => tx<BookingListRow[]>`
    select b.id, b.reference, b.status, b.total_cents, b.currency, l.name as location_name, l.timezone, b.created_at,
      min(bi.starts_at) as first_start, max(bi.ends_at) as last_end, array_agg(distinct s.key) as services
    from bookings b join locations l on l.id = b.location_id join booking_items bi on bi.booking_id = b.id join services s on s.id = bi.service_id
    where b.user_id = ${userId} group by b.id, l.name, l.timezone order by min(bi.starts_at) desc limit 100`);
}

export async function walletSummary(userId: string) {
  return withUser(userId, async (tx) => {
    const [credit] = await tx<{ c: number }[]>`select coalesce(sum(amount_cents),0)::int as c from wallet_ledger where user_id = ${userId}`;
    const [loyalty] = await tx<{ points_balance: number; tier: string }[]>`select points_balance, tier from loyalty_accounts where user_id = ${userId}`;
    const [plan] = await tx<{ plan_key: string; credits_remaining_cents: number }[]>`select plan_key, credits_remaining_cents from app.my_membership()`;
    const [grants] = await tx<{ n: number }[]>`select count(*)::int as n from access_grants where user_id = ${userId} and status = 'active' and valid_until > now()`;
    return { creditCents: credit?.c ?? 0, points: loyalty?.points_balance ?? 0, tier: loyalty?.tier ?? "essential", plan: plan?.plan_key ?? "free", planCredits: plan?.credits_remaining_cents ?? 0, activeGrants: grants?.n ?? 0 };
  });
}
