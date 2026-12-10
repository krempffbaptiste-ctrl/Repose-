import "server-only";
import { asSystem, sql, withUser } from "./db";
import { BookingError } from "./booking";
import { confirmPaymentInTx, settleConfirmation } from "./payments";
import { randomToken, sha256 } from "./crypto";
import { sendEmail } from "./adapters/email";
import { audit } from "./audit";
import { env } from "./env";

export const K_ANONYMITY = 5;

export type Membership = { corporate_account_id: string; name: string; role: "admin" | "member"; monthly_allowance_cents: number | null; currency: string; is_demo: boolean };

export async function myMemberships(userId: string) {
  return withUser(userId, (tx) => tx<Membership[]>`
    select m.corporate_account_id, c.name, m.role, m.monthly_allowance_cents, c.currency, c.is_demo
    from corporate_members m join corporate_accounts c on c.id = m.corporate_account_id
    where m.user_id = ${userId} and m.status = 'active' and c.status = 'active'`);
}

/** Month-to-date company spend of one member (only bookings paid with the company account). */
async function memberMonthSpend(q: typeof sql, corpId: string, userId: string) {
  const [r] = await q<{ c: number }[]>`select coalesce(sum(p.amount_cents - p.refunded_cents),0)::int as c from payments p join bookings b on b.id = p.booking_id
    where p.provider = 'corporate_credit' and p.user_id = ${userId} and b.corporate_account_id = ${corpId} and p.status in ('succeeded','partially_refunded') and p.created_at >= date_trunc('month', now())`;
  return r?.c ?? 0;
}

/**
 * Pay a pending booking with the company account: allowance, monthly budget and credit balance are
 * checked and debited atomically (row lock on the account). Confirmation then follows the normal path.
 */
export async function payBookingWithCorporate(userId: string, bookingId: string, corpId: string) {
  // Debit and confirmation run in ONE transaction: the company balance can never be debited without the booking being confirmed.
  const outcome = await asSystem(async (tx) => {
    const [b] = await tx<{ total_cents: number; currency: string; status: string }[]>`select total_cents, currency, status from bookings where id = ${bookingId} and user_id = ${userId} for update`;
    if (!b || b.status !== "pending_payment") throw new BookingError("not_payable");
    const [m] = await tx<{ monthly_allowance_cents: number | null }[]>`select monthly_allowance_cents from corporate_members where corporate_account_id = ${corpId} and user_id = ${userId} and status = 'active'`;
    if (!m) throw new BookingError("forbidden_action");
    const [c] = await tx<{ credit_balance_cents: number; monthly_budget_cents: number | null; currency: string; status: string }[]>`select credit_balance_cents, monthly_budget_cents, currency, status from corporate_accounts where id = ${corpId} for update`;
    if (!c || c.status !== "active" || c.currency !== b.currency) throw new BookingError("corporate_unavailable");
    if (m.monthly_allowance_cents != null && (await memberMonthSpend(tx as unknown as typeof sql, corpId, userId)) + b.total_cents > m.monthly_allowance_cents) throw new BookingError("corporate_allowance");
    if (c.monthly_budget_cents != null) {
      const [mt] = await tx<{ c: number }[]>`select coalesce(sum(p.amount_cents - p.refunded_cents),0)::int as c from payments p join bookings bb on bb.id = p.booking_id
        where p.provider = 'corporate_credit' and bb.corporate_account_id = ${corpId} and p.status in ('succeeded','partially_refunded') and p.created_at >= date_trunc('month', now())`;
      if ((mt?.c ?? 0) + b.total_cents > c.monthly_budget_cents) throw new BookingError("corporate_budget");
    }
    if (c.credit_balance_cents < b.total_cents) throw new BookingError("corporate_balance");
    await tx`update corporate_accounts set credit_balance_cents = credit_balance_cents - ${b.total_cents} where id = ${corpId}`;
    await tx`update bookings set corporate_account_id = ${corpId} where id = ${bookingId}`;
    const [p] = await tx<{ id: string }[]>`insert into payments (user_id, booking_id, purpose, provider, provider_ref, idempotency_key, amount_cents, currency, status)
      values (${userId}, ${bookingId}, 'booking', 'corporate_credit', ${`corp:${corpId}:${bookingId}`}, ${`corp:${bookingId}:${Date.now()}`}, ${b.total_cents}, ${b.currency}, 'processing') returning id`;
    return confirmPaymentInTx(tx, p!.id);
  });
  return settleConfirmation(outcome);
}

async function assertCorpAdmin(userId: string, corpId: string) {
  const [r] = await withUser(userId, (tx) => tx<{ role: string | null }[]>`select app.corp_role(${corpId}::uuid) as role`);
  if (r?.role !== "admin") throw new BookingError("forbidden_action");
}

export async function corporateDashboard(userId: string, corpId: string) {
  await assertCorpAdmin(userId, corpId);
  const [account] = await sql<{ name: string; billing_email: string; credit_balance_cents: number; monthly_budget_cents: number | null; currency: string; is_demo: boolean }[]>`
    select name, billing_email, credit_balance_cents, monthly_budget_cents, currency, is_demo from corporate_accounts where id = ${corpId}`;
  const members = await sql<{ user_id: string | null; email: string | null; name: string | null; role: string; status: string; monthly_allowance_cents: number | null; month_spend: number }[]>`
    select m.user_id, coalesce(u.email::text, m.invited_email::text) as email, coalesce(p.display_name, p.first_name) as name, m.role, m.status, m.monthly_allowance_cents,
      coalesce((select sum(pa.amount_cents - pa.refunded_cents) from payments pa join bookings b on b.id = pa.booking_id
        where pa.provider = 'corporate_credit' and pa.user_id = m.user_id and b.corporate_account_id = m.corporate_account_id and pa.status in ('succeeded','partially_refunded') and pa.created_at >= date_trunc('month', now())), 0)::int as month_spend
    from corporate_members m left join users u on u.id = m.user_id left join profiles p on p.user_id = m.user_id
    where m.corporate_account_id = ${corpId} and m.status <> 'removed' order by m.role, email`;
  const invitations = await sql<{ id: string; email: string; expires_at: Date }[]>`select id, email, expires_at from corporate_invitations where corporate_account_id = ${corpId} and accepted_at is null and expires_at > now() order by created_at desc`;
  return { account: account!, members, invitations, insights: await businessInsights(corpId) };
}

/**
 * BUSINESS AI insights: aggregated, anonymous usage of company-paid bookings only.
 * Groups with fewer than K_ANONYMITY distinct people are suppressed. Health is never included
 * (health appointments are not company-payable and are excluded by universe anyway).
 */
export async function businessInsights(corpId: string) {
  const byUniverse = await sql<{ universe: string; bookings: number; people: number; spend: number }[]>`
    select s.universe, count(distinct b.id)::int as bookings, count(distinct b.user_id)::int as people, coalesce(sum(bi.total_cents),0)::int as spend
    from bookings b join booking_items bi on bi.booking_id = b.id join services s on s.id = bi.service_id
    where b.corporate_account_id = ${corpId} and b.status in ('confirmed','checked_in','completed') and s.universe <> 'health' and b.created_at > now() - interval '90 days'
    group by s.universe`;
  const byHour = await sql<{ bucket: string; people: number; bookings: number }[]>`
    select case when extract(hour from bi.starts_at at time zone l.timezone) < 6 then 'night' when extract(hour from bi.starts_at at time zone l.timezone) < 12 then 'morning'
      when extract(hour from bi.starts_at at time zone l.timezone) < 18 then 'afternoon' else 'evening' end as bucket,
      count(distinct b.user_id)::int as people, count(distinct b.id)::int as bookings
    from bookings b join booking_items bi on bi.booking_id = b.id join services s on s.id = bi.service_id join locations l on l.id = b.location_id
    where b.corporate_account_id = ${corpId} and b.status in ('confirmed','checked_in','completed') and s.universe <> 'health' and b.created_at > now() - interval '90 days'
    group by 1`;
  return {
    byUniverse: byUniverse.filter((r) => r.people >= K_ANONYMITY), suppressedUniverses: byUniverse.filter((r) => r.people < K_ANONYMITY).length,
    byHour: byHour.filter((r) => r.people >= K_ANONYMITY), totalPeople: byUniverse.reduce((m, r) => Math.max(m, r.people), 0),
  };
}

export async function inviteMember(userId: string, corpId: string, email: string, allowanceCents: number | null) {
  await assertCorpAdmin(userId, corpId);
  const token = randomToken(32);
  // a new invitation replaces any pending one for the same email (only the latest link works)
  await sql`delete from corporate_invitations where corporate_account_id = ${corpId} and lower(email) = lower(${email}) and accepted_at is null`;
  await sql`insert into corporate_invitations (corporate_account_id, email, token_hash, invited_by, expires_at) values (${corpId}, ${email}, ${sha256(token)}, ${userId}, now() + interval '14 days')`;
  if (allowanceCents != null) await sql`insert into corporate_members (corporate_account_id, user_id, invited_email, role, status, monthly_allowance_cents)
    select ${corpId}, u.id, ${email}, 'member', 'invited', ${allowanceCents} from users u where u.email = ${email} on conflict do nothing`;
  await sendEmail({ to: email, template: "corporate_invitation", subject: "Invitation RIPOSE Business", text: `Rejoignez votre entreprise sur RIPOSE / Join your company on RIPOSE: ${env.APP_URL}/corporate/join?token=${token}` });
  await audit({ actorId: userId, action: "corporate.invite", entity: "corporate_account", entityId: corpId, metadata: { email } });
}

export async function acceptInvitation(userId: string, email: string, token: string) {
  return asSystem(async (tx) => {
    const [inv] = await tx<{ id: string; corporate_account_id: string; email: string }[]>`select id, corporate_account_id, email from corporate_invitations where token_hash = ${sha256(token)} and accepted_at is null and expires_at > now() for update`;
    if (!inv || inv.email.toLowerCase() !== email.toLowerCase()) return null;
    await tx`update corporate_invitations set accepted_at = now() where id = ${inv.id}`;
    await tx`insert into corporate_members (corporate_account_id, user_id, role, status) values (${inv.corporate_account_id}, ${userId}, 'member', 'active')
      on conflict (corporate_account_id, user_id) do update set status = 'active'`;
    await audit({ actorId: userId, action: "corporate.join", entity: "corporate_account", entityId: inv.corporate_account_id }, tx);
    return inv.corporate_account_id;
  });
}

export async function updateMember(userId: string, corpId: string, memberId: string, patch: { allowanceCents?: number | null; remove?: boolean }) {
  await assertCorpAdmin(userId, corpId);
  if (memberId === userId && patch.remove) throw new BookingError("forbidden_action");
  if (patch.remove) await sql`update corporate_members set status = 'removed' where corporate_account_id = ${corpId} and user_id = ${memberId}`;
  else await sql`update corporate_members set monthly_allowance_cents = ${patch.allowanceCents ?? null} where corporate_account_id = ${corpId} and user_id = ${memberId}`;
  await audit({ actorId: userId, action: patch.remove ? "corporate.member_remove" : "corporate.member_allowance", entity: "corporate_account", entityId: corpId, metadata: { memberId, allowance: patch.allowanceCents ?? null } });
}

/** The member's own view: allowance and month-to-date company spend (never other members' data). */
export async function myCorporateUsage(userId: string, corpId: string) {
  const [m] = await withUser(userId, (tx) => tx<{ monthly_allowance_cents: number | null }[]>`
    select monthly_allowance_cents from corporate_members where corporate_account_id = ${corpId} and user_id = ${userId} and status = 'active'`);
  if (!m) return null;
  return { allowanceCents: m.monthly_allowance_cents, spentCents: await memberMonthSpend(sql, corpId, userId) };
}
