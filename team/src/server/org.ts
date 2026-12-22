import "server-only";
import { withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";

export type Unit = { id: string; parent_id: string | null; type: string; name: string; country: string; timezone: string; currency: string; legal_name: string | null; registration_number: string | null; is_active: boolean; is_demo: boolean; depth: number };
export const UNIT_TYPES = ["group", "subsidiary", "branch", "directorate", "region", "establishment", "department", "team"] as const;

export async function getUnit(tx: Tx, id: string): Promise<Unit> {
  const [u] = await tx<Unit[]>`select *, nlevel(path) depth from org_units where id = ${id}`;
  if (!u) throw new DomainError("not_found");
  return u;
}
/** Units where the user holds a permission, in tree order (parents before children, siblings by name). */
export const scopedUnits = (u: CurrentUser, perm: string) => withUser(u.id, async (tx) =>
  treeOrder(await tx<Unit[]>`select *, nlevel(path) depth from org_units where is_active and id = any((select app.perm_units(${perm}))::uuid[])`));
export const allUnits = (u: CurrentUser) => withUser(u.id, async (tx) => treeOrder(await tx<Unit[]>`select *, nlevel(path) depth from org_units`));

export function treeOrder<T extends { id: string; parent_id: string | null; name: string }>(units: T[]): T[] {
  const ids = new Set(units.map((u) => u.id));
  const kids = new Map<string | null, T[]>();
  for (const u of units) { const p = u.parent_id && ids.has(u.parent_id) ? u.parent_id : null; kids.set(p, [...(kids.get(p) ?? []), u]); }
  const walk = (p: string | null): T[] => (kids.get(p) ?? []).sort((a, b) => a.name.localeCompare(b.name)).flatMap((u) => [u, ...walk(u.id)]);
  return walk(null);
}

/** Organisation chart: headcount (direct and total) and the person in charge of each unit. */
export async function orgChart(u: CurrentUser) {
  return withUser(u.id, async (tx) => treeOrder(await tx<(Unit & { direct: number; total: number; heads: string | null })[]>`
    with c as (select org_unit_id, count(*)::int n from employees where status <> 'departed' group by 1)
    select o.*, nlevel(o.path) depth, coalesce(max(c0.n), 0)::int direct,
      coalesce((select sum(c.n) from org_units d join c on c.org_unit_id = d.id where d.path <@ o.path), 0)::int total,
      (select string_agg(e.first_name || ' ' || e.last_name || ' — ' || e.job_title, ', ') from employees e where e.org_unit_id = o.id and e.job_family = 'management' and e.status = 'active') heads
    from org_units o left join c c0 on c0.org_unit_id = o.id where o.is_active group by o.id`));
}

export type UnitInput = { parentId: string; type: string; name: string; legalName: string | null; registrationNumber: string | null; country: string | null; timezone: string | null; currency: string | null };
export async function createUnit(u: CurrentUser, i: UnitInput) {
  return withUser(u.id, async (tx) => {
    const p = await getUnit(tx, i.parentId);
    const tz = i.timezone || p.timezone;
    assertTimezone(tz);
    const [r] = await tx<{ id: string }[]>`insert into org_units (parent_id, type, name, legal_name, registration_number, country, timezone, currency, path, is_demo)
      values (${p.id}, ${i.type}, ${i.name}, ${i.legalName}, ${i.registrationNumber}, ${(i.country || p.country).toUpperCase()}, ${tz}, ${(i.currency || p.currency).toUpperCase()}, ''::ltree, ${p.is_demo}) returning id`;
    await tx`select app.audit('unit.create', 'org_unit', ${r!.id}, ${r!.id}, ${tx.json({ name: i.name, type: i.type })})`;
    return r!.id;
  });
}
export async function updateUnit(u: CurrentUser, id: string, i: { name: string; legalName: string | null; registrationNumber: string | null; parentId: string | null; active: boolean }) {
  return withUser(u.id, async (tx) => {
    const cur = await getUnit(tx, id);
    if (!i.active && cur.is_active) {
      const [n] = await tx<{ n: number }[]>`select count(*)::int n from employees e join org_units o on o.id = e.org_unit_id join org_units t on t.id = ${id} where o.path <@ t.path and e.status <> 'departed'`;
      if (n!.n > 0) throw new DomainError("unit_not_empty");
    }
    const parent = cur.parent_id ? i.parentId ?? cur.parent_id : null;
    const r = await tx`update org_units set name = ${i.name}, legal_name = ${i.legalName}, registration_number = ${i.registrationNumber}, is_active = ${i.active} where id = ${id}`;
    if (r.count !== 1) throw new DomainError("forbidden");
    if (parent !== cur.parent_id) await tx`update org_units set parent_id = ${parent} where id = ${id}`;
    await tx`select app.audit('unit.update', 'org_unit', ${id}, ${id}, ${tx.json({ before: { name: cur.name, parent: cur.parent_id, active: cur.is_active }, after: { name: i.name, parent, active: i.active } })})`;
  });
}
function assertTimezone(tz: string) { try { new Intl.DateTimeFormat("en", { timeZone: tz }); } catch { throw new DomainError("invalid"); } }
