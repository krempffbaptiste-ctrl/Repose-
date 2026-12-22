import "server-only";
import type { Tx } from "./db";

/** In-app notification, stored as a key + parameters so that each reader sees it in their own language. */
export async function notify(tx: Tx, userId: string | null | undefined, kind: string, params: Record<string, string | number>, link: string | null) {
  if (userId) await tx`insert into notifications (user_id, kind, params, link) values (${userId}, ${kind}, ${tx.json(params)}, ${link})`;
}
export async function userOf(tx: Tx, employeeId: string): Promise<string | null> {
  return (await tx<{ user_id: string | null }[]>`select user_id from employees where id = ${employeeId}`)[0]?.user_id ?? null;
}
/**
 * Who should act for this employee: their line manager when they hold the permission, else the holders on the
 * closest unit above. Never the employee, so nobody is asked to approve their own request.
 */
export async function approversOf(tx: Tx, employeeId: string, permission: string): Promise<string[]> {
  const rows = await tx<{ user_id: string; is_manager: boolean; depth: number }[]>`
    select ra.user_id, bool_or(m.user_id is not null) is_manager, max(nlevel(s.path)) depth
    from employees e join org_units u on u.id = e.org_unit_id
    join org_units s on s.path @> u.path
    join role_assignments ra on ra.org_unit_id = s.id and ra.starts_at <= now() and (ra.expires_at is null or ra.expires_at > now())
    join role_permissions rp on rp.role_key = ra.role_key and rp.permission = ${permission}
    left join employees m on m.id = e.manager_id and m.user_id = ra.user_id
    where e.id = ${employeeId} and ra.user_id is distinct from e.user_id group by ra.user_id`;
  const manager = rows.filter((r) => r.is_manager);
  if (manager.length) return manager.map((r) => r.user_id);
  const deepest = Math.max(...rows.map((r) => r.depth));
  return rows.filter((r) => r.depth === deepest).map((r) => r.user_id);
}
