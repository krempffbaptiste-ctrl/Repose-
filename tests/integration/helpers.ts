import { sql } from "@/server/db";

export async function getIds() {
  const [loc] = await sql<{ id: string; timezone: string }[]>`select id, timezone from locations where slug = 'demo-paris-airport'`;
  const [svc] = await sql<{ id: string }[]>`select id from services where key = 'sleep.cabin'`;
  const [cabin] = await sql<{ id: string }[]>`select id from resources where location_id = ${loc!.id} and code = 'C-01'`;
  return { locationId: loc!.id, tz: loc!.timezone, sleepId: svc!.id, cabinId: cabin!.id };
}
export async function makeUser(tag: string) {
  const email = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@test.ripose.ai`;
  const [u] = await sql<{ id: string }[]>`insert into users (email, password_hash, is_demo) values (${email}, 'x', true) returning id`;
  await sql`insert into profiles (user_id) values (${u!.id})`;
  return u!.id;
}
export async function userByEmail(email: string) {
  const [u] = await sql<{ id: string }[]>`select id from users where email = ${email}`;
  return u!.id;
}
/** a future start time aligned to the hour, far enough to avoid seed collisions */
const RUN_OFFSET = 30 + Math.floor(Math.random() * 30_000); // rows stay in the database: a wide range keeps repeated runs on distinct days
export function futureSlot(daysAhead: number, hourUtc: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead + (daysAhead > 0 ? RUN_OFFSET : 0));
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d;
}
