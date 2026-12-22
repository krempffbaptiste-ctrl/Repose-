import "server-only";
import { asSystem, sql, withUser } from "../db";
import { env } from "../env";
import { randomToken, sha256 } from "../crypto";
import { sendEmail } from "../adapters/email";
import { audit } from "../audit";
import { addMinutes, localDateStr, shiftDateStr, zonedToUtc } from "@/lib/time";
import type { Address, Delivery } from "@/lib/connect";
import { ConnectError } from "./catalog";
import { releaseUnpaidOrders } from "./orders";
import { nextRef, notifyTeam } from "./refs";

export type Membership = { customer_id: string; name: string; segment: string; role: "owner" | "manager" | "member"; is_demo: boolean };
export async function memberships(userId: string) {
  return withUser(userId, (tx) => tx<Membership[]>`select m.customer_id, c.name, c.segment, m.role, c.is_demo from connect_members m join connect_customers c on c.id = m.customer_id where m.user_id = ${userId} order by m.created_at`);
}
export type Customer = { id: string; name: string; segment: string; vat_number: string | null; phone: string | null; billing: Partial<Address>; delivery: Partial<Delivery>; is_demo: boolean };
export async function getCustomer(userId: string, id: string) {
  const [c] = await withUser(userId, (tx) => tx<Customer[]>`select id, name, segment, vat_number, phone, billing, delivery, is_demo from connect_customers where id = ${id}`);
  return c ?? null;
}
export async function updateCustomer(userId: string, id: string, p: { name: string; segment: string; vatNumber: string; phone: string; billing: Address; delivery: Delivery }) {
  const r = await withUser(userId, (tx) => tx`update connect_customers set name = ${p.name}, segment = ${p.segment}, vat_number = ${p.vatNumber || null}, phone = ${p.phone || null}, billing = ${tx.json(p.billing)}, delivery = ${tx.json(p.delivery)}, updated_at = now() where id = ${id} returning id`);
  if (!r.length) throw new ConnectError("forbidden");
}

export type QuoteListRow = { id: string; reference: string; kind: string; status: string; subtotal_cents: number; has_unpriced: boolean; currency: string; acquisition: string | null; created_at: Date; expired: boolean };
export async function listQuotes(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<QuoteListRow[]>`select id, reference, kind, status, subtotal_cents, has_unpriced, trim(currency) as currency, acquisition, created_at, (valid_until is not null and valid_until < current_date) as expired from connect_quotes where customer_id = ${customerId} order by created_at desc limit 100`);
}
export async function listInvoices(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<{ id: string; number: string; kind: string; total_cents: number; currency: string; issued_at: Date; order_reference: string }[]>`select i.id, i.number, i.kind, i.total_cents, trim(i.currency) as currency, i.issued_at, o.reference as order_reference from invoices i join connect_orders o on o.id = i.connect_order_id where o.customer_id = ${customerId} order by i.issued_at desc limit 200`);
}
export type ContractRow = { id: string; reference: string; customer_id: string; status: string; monthly_cents: number; currency: string; starts_on: string | null; ends_on: string | null; terms: string | null; order_reference: string | null };
export async function listContracts(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<ContractRow[]>`select k.id, k.reference, k.customer_id, k.status, k.monthly_cents, trim(k.currency) as currency, to_char(k.starts_on,'YYYY-MM-DD') as starts_on, to_char(k.ends_on,'YYYY-MM-DD') as ends_on, k.terms, o.reference as order_reference from connect_contracts k left join connect_orders o on o.id = k.order_id where k.customer_id = ${customerId} order by k.created_at desc`);
}

/* ------------------------------------------------------------------ authorised users */
export async function team(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<{ user_id: string; email: string; display_name: string | null; role: string; created_at: Date }[]>`select * from app.connect_team(${customerId})`);
}
async function assertBuyer(userId: string, customerId: string) {
  const [r] = await withUser(userId, (tx) => tx<{ role: string | null }[]>`select app.connect_role(${customerId}) as role`);
  if (!r || !["owner", "manager"].includes(r.role ?? "")) throw new ConnectError("forbidden");
  return r.role as "owner" | "manager";
}
export async function invite(userId: string, customerId: string, email: string, role: "manager" | "member") {
  const mine = await assertBuyer(userId, customerId);
  if (role === "manager" && mine !== "owner") throw new ConnectError("forbidden");
  const token = randomToken(32);
  const name = await asSystem(async (tx) => {
    await tx`delete from connect_invitations where customer_id = ${customerId} and email = ${email} and accepted_at is null`;
    await tx`insert into connect_invitations (customer_id, email, role, token_hash, invited_by, expires_at) values (${customerId}, ${email}, ${role}, ${sha256(token)}, ${userId}, now() + interval '7 days')`;
    await audit({ actorId: userId, action: "connect.member_invite", entity: "connect_customer", entityId: customerId, metadata: { role } }, tx);
    const [c] = await tx<{ name: string }[]>`select name from connect_customers where id = ${customerId}`;
    return c!.name;
  });
  await sendEmail({ to: email, subject: `RIPOSE CONNECT — ${name}`, template: "connect_invitation", text: `${name} vous invite à rejoindre son espace RIPOSE CONNECT (lien valable 7 jours).\n${name} invites you to join its RIPOSE CONNECT space (link valid for 7 days).\n\n${env.APP_URL}/connect/rejoindre?token=${token}` });
}
/** The invitation is personal: it can only be accepted by the invited email address. */
export async function acceptInvite(user: { id: string; email: string }, token: string) {
  return asSystem(async (tx) => {
    const [i] = await tx<{ id: string; customer_id: string; role: string }[]>`select id, customer_id, role from connect_invitations where token_hash = ${sha256(token)} and email = ${user.email} and accepted_at is null and expires_at > now() for update`;
    if (!i) throw new ConnectError("invalid_invitation");
    await tx`insert into connect_members (customer_id, user_id, role) values (${i.customer_id}, ${user.id}, ${i.role}) on conflict (customer_id, user_id) do nothing`;
    await tx`update connect_invitations set accepted_at = now() where id = ${i.id}`;
    return i.customer_id;
  });
}
export async function removeMember(userId: string, customerId: string, memberId: string) {
  const mine = await assertBuyer(userId, customerId);
  const r = await sql`delete from connect_members where customer_id = ${customerId} and user_id = ${memberId} and role <> 'owner' and (${mine} = 'owner' or role = 'member') returning user_id`;
  if (!r.length) throw new ConnectError("forbidden");
  await audit({ actorId: userId, action: "connect.member_remove", entity: "connect_customer", entityId: customerId, metadata: { memberId } });
}

/* ------------------------------------------------------------------ cocoons */
export type Unit = { id: string; label: string; serial_number: string | null; site: string; room: string; status: "in_service" | "cleaning" | "maintenance" | "retired"; timezone: string; last_cleaned_at: Date | null; installed_on: string | null; product_name: string | null; is_demo: boolean };
export async function listUnits(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<Unit[]>`select u.id, u.label, u.serial_number, u.site, u.room, u.status, u.timezone, u.last_cleaned_at, to_char(u.installed_on,'YYYY-MM-DD') as installed_on, p.name as product_name, u.is_demo
    from connect_units u left join connect_products p on p.id = u.product_id where u.customer_id = ${customerId} and u.status <> 'retired' order by u.site, u.label`);
}
export const SLOT_MIN = 30;
export const BOOKING_DAYS = 14;
const FIRST = 8 * 60, LAST = 20 * 60;
export type Slot = { startsAt: Date; state: "free" | "busy" | "past" | "mine"; reservationId?: string };

/** Slots of one day for each cocoon. Colleagues' bookings appear only as "busy", never with a name. */
export async function dayAvailability(userId: string, customerId: string, units: Unit[], day: string) {
  const out = new Map<string, Slot[]>();
  if (!units.length) return out;
  const from = addMinutes(zonedToUtc(day, "00:00", "UTC"), -14 * 60), to = addMinutes(from, 52 * 60);
  const { busy, mine } = await withUser(userId, async (tx) => ({
    busy: await tx<{ unit_id: string; starts_at: Date; ends_at: Date }[]>`select * from app.connect_busy(${customerId}, ${from}, ${to})`,
    mine: await tx<{ id: string; unit_id: string; starts_at: Date }[]>`select id, unit_id, starts_at from connect_reservations where user_id = ${userId} and status = 'booked' and starts_at >= ${from} and starts_at < ${to}`,
  }));
  for (const u of units) {
    const slots: Slot[] = [];
    for (let m = FIRST; m < LAST; m += SLOT_MIN) {
      const s = zonedToUtc(day, `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, u.timezone), e = addMinutes(s, SLOT_MIN);
      const own = mine.find((r) => r.unit_id === u.id && r.starts_at.getTime() === s.getTime());
      const taken = busy.some((b) => b.unit_id === u.id && b.starts_at < e && b.ends_at > s);
      slots.push({ startsAt: s, state: own ? "mine" : s.getTime() < Date.now() ? "past" : taken ? "busy" : "free", reservationId: own?.id });
    }
    out.set(u.id, slots);
  }
  return out;
}
export async function reserve(userId: string, unitId: string, startsAt: Date) {
  try {
    await withUser(userId, async (tx) => {
      const [u] = await tx<{ status: string; timezone: string }[]>`select status, timezone from connect_units where id = ${unitId}`;
      if (!u) throw new ConnectError("not_found");
      if (u.status !== "in_service") throw new ConnectError("unit_unavailable");
      const today = localDateStr(new Date(), u.timezone), day = localDateStr(startsAt, u.timezone);
      const offset = (startsAt.getTime() - zonedToUtc(day, "08:00", u.timezone).getTime()) / 60_000;
      if (startsAt.getTime() < Date.now() || day > shiftDateStr(today, BOOKING_DAYS) || offset < 0 || offset >= LAST - FIRST || offset % SLOT_MIN !== 0) throw new ConnectError("invalid_slot");
      await tx`select pg_advisory_xact_lock(hashtextextended(${"connect-res:" + userId}, 0))`;
      await tx`select pg_advisory_xact_lock(hashtextextended(${"connect-unit:" + unitId}, 0))`; // no deadlock on the exclusion constraint
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from connect_reservations where user_id = ${userId} and status = 'booked' and starts_at > now()`;
      if (n!.n >= 3) throw new ConnectError("too_many_reservations");
      await tx`insert into connect_reservations (unit_id, user_id, starts_at, ends_at) values (${unitId}, ${userId}, ${startsAt}, ${addMinutes(startsAt, SLOT_MIN)})`;
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23P01") throw new ConnectError("slot_taken");
    throw e;
  }
}
export async function cancelReservation(userId: string, id: string) {
  await withUser(userId, (tx) => tx`update connect_reservations set status = 'cancelled' where id = ${id} and user_id = ${userId} and status = 'booked' and starts_at > now()`);
}
/** Aggregates only; groups under five distinct people never leave the database. */
export async function usage(userId: string, customerId: string) {
  return withUser(userId, (tx) => tx<{ bucket: "morning" | "midday" | "afternoon" | "evening"; reservations: number }[]>`select * from app.connect_usage(${customerId})`);
}
/** Log a cleaning and put the cocoon back in service. */
export async function logCleaning(userId: string, unitId: string, note: string | null) {
  const [u] = await withUser(userId, (tx) => tx<{ customer_id: string }[]>`select customer_id from connect_units where id = ${unitId}`);
  if (!u) throw new ConnectError("not_found");
  await assertBuyer(userId, u.customer_id);
  await asSystem(async (tx) => {
    await tx`insert into connect_cleanings (unit_id, note) values (${unitId}, ${note})`;
    await tx`update connect_units set last_cleaned_at = now(), status = case when status = 'cleaning' then 'in_service' else status end where id = ${unitId}`;
  });
}
export async function setUnitCleaning(userId: string, unitId: string) {
  const [u] = await withUser(userId, (tx) => tx<{ customer_id: string }[]>`select customer_id from connect_units where id = ${unitId}`);
  if (!u) throw new ConnectError("not_found");
  await assertBuyer(userId, u.customer_id);
  await sql`update connect_units set status = 'cleaning' where id = ${unitId} and status = 'in_service'`;
}

/* ------------------------------------------------------------------ maintenance */
export type ServiceRow = { id: string; reference: string; customer_id: string; customer_name: string; unit_label: string | null; category: string; description: string; status: string; scheduled_for: string | null; reply: string | null; created_at: Date; is_demo: boolean };
export async function listService(userId: string, customerId?: string) {
  return withUser(userId, (tx) => tx<ServiceRow[]>`select s.id, s.reference, s.customer_id, c.name as customer_name, u.label as unit_label, s.category, s.description, s.status, to_char(s.scheduled_for,'YYYY-MM-DD') as scheduled_for, s.reply, s.created_at, s.is_demo
    from connect_service_requests s join connect_customers c on c.id = s.customer_id left join connect_units u on u.id = s.unit_id where (${customerId ?? null}::uuid is null or s.customer_id = ${customerId ?? null}) order by s.created_at desc limit 200`);
}
export async function createService(userId: string, p: { customerId: string; unitId: string | null; category: string; description: string }) {
  const reference = await withUser(userId, async (tx) => {
    const [ok] = await tx<{ role: string | null }[]>`select app.connect_role(${p.customerId}) as role`;
    if (!ok?.role) throw new ConnectError("forbidden");
    if (p.unitId) {
      const [u] = await tx`select 1 from connect_units where id = ${p.unitId} and customer_id = ${p.customerId}`;
      if (!u) throw new ConnectError("not_found");
    }
    const ref = await nextRef(tx, "SAV");
    await tx`insert into connect_service_requests (reference, customer_id, unit_id, user_id, category, description) values (${ref}, ${p.customerId}, ${p.unitId}, ${userId}, ${p.category}, ${p.description})`;
    return ref;
  });
  await notifyTeam({ kind: "connect_service", title: { fr: "Demande de maintenance", en: "Maintenance request" }, body: { fr: reference, en: reference }, link: "/admin/connect/service" });
  return reference;
}

/** Periodic, idempotent: unpaid orders, expired quotes, and GDPR minimisation. */
export async function connectTick() {
  return {
    connectOrdersReleased: await releaseUnpaidOrders(),
    connectQuotesExpired: (await sql`update connect_quotes set status = 'expired', updated_at = now() where status = 'sent' and valid_until < current_date returning id`).length,
    connectReservationsAnonymised: (await sql`update connect_reservations set user_id = null where user_id is not null and ends_at < now() - interval '35 days' returning id`).length,
    // prospects who never became customers: deleted after 3 years
    connectRequestsPurged: (await sql`delete from connect_quotes where customer_id is null and created_at < now() - interval '3 years' returning id`).length,
  };
}
