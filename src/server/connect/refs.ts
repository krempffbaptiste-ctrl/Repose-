import "server-only";
import { sql, type Tx } from "../db";
import { notify } from "../notify";

export async function nextRef(tx: Tx, prefix: "DEV" | "CMD" | "LOC" | "SAV") {
  const [r] = await tx<{ n: string }[]>`select nextval('connect_ref_seq')::text as n`;
  return `${prefix}-${new Date().getFullYear()}-${r!.n.padStart(5, "0")}`;
}

/** Tell the RIPOSE CONNECT team (in-app, plus email following each person's preferences). */
export async function notifyTeam(n: { kind: string; title: { fr: string; en: string }; body: { fr: string; en: string }; link: string }) {
  const team = await sql<{ user_id: string }[]>`select distinct ra.user_id from role_assignments ra join role_permissions rp on rp.role_key = ra.role_key and rp.permission_key = 'connect.manage'
    where ra.organization_id is null and ra.location_id is null limit 20`;
  for (const m of team) await notify(m.user_id, n);
}
/** Tell the people allowed to buy for an establishment. */
export async function notifyBuyers(customerId: string, n: { kind: string; title: { fr: string; en: string }; body: { fr: string; en: string }; link: string }) {
  const rows = await sql<{ user_id: string }[]>`select user_id from connect_members where customer_id = ${customerId} and role in ('owner','manager')`;
  for (const m of rows) await notify(m.user_id, n);
}
