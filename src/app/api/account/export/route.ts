import { getCurrentUser } from "@/server/auth";
import { withUser } from "@/server/db";
import { audit } from "@/server/audit";
import { rateLimit } from "@/server/rate-limit";

/** GDPR art. 15/20 export — everything readable by the user through RLS. Secrets (hashes, nonces, PIN lookups) are excluded. */
export async function GET() {
  const u = await getCurrentUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`export:${u.id}`, 5, 3600))) return new Response("Too many requests", { status: 429 });
  const data = await withUser(u.id, async (tx) => ({
    user: (await tx`select id, email, phone, email_verified_at, phone_verified_at, mfa_enabled, created_at from users where id = ${u.id}`)[0],
    profile: (await tx`select * from profiles where user_id = ${u.id}`)[0],
    consents: await tx`select purpose, granted, policy_version, source, created_at from consent_records where user_id = ${u.id} order by created_at`,
    sessions: await tx`select created_at, last_seen_at, user_agent, revoked_at from auth_sessions where user_id = ${u.id}`,
    bookings: await tx`select b.reference, b.status, b.total_cents, b.currency, b.created_at, b.cancelled_at, l.name as location,
      (select json_agg(json_build_object('starts_at', bi.starts_at, 'ends_at', bi.ends_at, 'status', bi.status, 'total_cents', bi.total_cents)) from booking_items bi where bi.booking_id = b.id) as items
      from bookings b join locations l on l.id = b.location_id where b.user_id = ${u.id} order by b.created_at`,
    payments: await tx`select purpose, provider, amount_cents, refunded_cents, currency, status, created_at from payments where user_id = ${u.id}`,
    invoices: await tx`select number, kind, total_cents, currency, issued_at, lines from invoices where user_id = ${u.id}`,
    accessGrants: await tx`select kind, status, valid_from, valid_until, use_count, created_at from access_grants where user_id = ${u.id}`,
    orders: await tx`select reference, status, total_cents, currency, created_at from orders where user_id = ${u.id}`,
    subscriptions: await tx`select (select key from membership_plans p where p.id = plan_id) as plan, status, current_period_start, current_period_end, created_at from subscriptions where user_id = ${u.id}`,
    loyalty: await tx`select * from loyalty_transactions where user_id = ${u.id}`,
    favorites: await tx`select l.name, f.created_at from favorites f join locations l on l.id = f.location_id where f.user_id = ${u.id}`,
    reviews: await tx`select rating, comment, created_at from reviews where user_id = ${u.id}`,
    supportTickets: await tx`select subject, status, created_at from support_tickets where user_id = ${u.id}`,
    notifications: await tx`select kind, category, title, created_at, read_at from notifications where user_id = ${u.id}`,
    connect: {
      requests: await tx`select reference, kind, status, establishment, contact_name, email, phone, message, created_at from connect_quotes where user_id = ${u.id}`,
      orders: await tx`select reference, status, total_cents, currency, created_at from connect_orders where user_id = ${u.id}`,
      memberships: await tx`select c.name, m.role, m.created_at from connect_members m join connect_customers c on c.id = m.customer_id where m.user_id = ${u.id}`,
      reservations: await tx`select starts_at, ends_at, status from connect_reservations where user_id = ${u.id}`,
      serviceRequests: await tx`select reference, category, description, status, created_at from connect_service_requests where user_id = ${u.id}`,
    },
    appointments: await tx`select starts_at, ends_at, status, created_at from appointments where patient_id = ${u.id}`,
    fitness: { goals: await tx`select * from fitness_goals where user_id = ${u.id}`, workouts: await tx`select * from workouts where user_id = ${u.id}` },
  }));
  await audit({ actorId: u.id, action: "account.export", entity: "user", entityId: u.id });
  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), controller: "RIPOSE", ...data }, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="ripose-data-${new Date().toISOString().slice(0, 10)}.json"`, "cache-control": "no-store" },
  });
}
