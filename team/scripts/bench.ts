/* Measures the main screens' queries with synthetic people, WITH row level security, in a throwaway local database (<db>_bench).
   npm run bench -- [people=50000]. It measures the database only, not a full production load. */
try { process.loadEnvFile(".env"); } catch { /* environment only */ }
import { execFileSync } from "node:child_process";
async function main() {
  const people = Number(process.argv[2] ?? 50_000), teams = Math.ceil(people / 25);
  const base = process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/ripose_team";
  process.env.DATABASE_URL = base.replace(/\/([^/?]+)(\?.*)?$/, "/$1_bench$2");
  execFileSync("npx", ["tsx", "scripts/migrate.ts", "--reset"], { env: { ...process.env, DATABASE_URL_UNPOOLED: "", POSTGRES_URL_NON_POOLING: "" }, stdio: "ignore" });
  const { sql, asSystem } = await import("../src/server/db"); const { loadUser } = await import("../src/server/auth");
  const { today, weekStart } = await import("../src/lib/time"); const week = weekStart(today("Europe/Paris"));
  const t0 = performance.now();
  await asSystem(async (tx) => {
    await tx`insert into org_units (type, name, country, timezone, currency, path) values ('group', 'Bench', 'FR', 'Europe/Paris', 'EUR', ''::ltree)`;
    const level = async (parent: string, type: string, n: number) => tx`insert into org_units (parent_id, type, name, country, timezone, currency, path) select p.id, ${type}, ${type} || '-' || g, 'FR', 'Europe/Paris', 'EUR', ''::ltree from generate_series(1, ${n}::int) g join (select id, row_number() over (order by name, id) - 1 rn, count(*) over () c from org_units where type = ${parent}) p on p.rn = g % p.c`;
    await level("group", "subsidiary", 10); await level("subsidiary", "region", 50); await level("region", "establishment", Math.ceil(teams / 5)); await level("establishment", "team", teams);
    await tx`create temp table g on commit drop as select g n, gen_random_uuid() uid, gen_random_uuid() eid, (array(select id from org_units where type = 'team' order by id))[1 + g % ${teams}::int] unit from generate_series(1, ${people}::int) g`;
    await tx`insert into users (id, email, status) select uid, 'b' || n || '@bench.example', 'active' from g`;
    await tx`insert into employees (id, user_id, first_name, last_name, job_title, job_family, org_unit_id, hire_date) select eid, uid, 'P' || n, 'Bench' || (n * 7919 % 100003), 'Agent', 'security', unit, '2024-01-01' from g`;
    await tx`insert into contracts (employee_id, type, job_title, weekly_minutes, start_date) select eid, 'permanent', 'Agent', 2100, '2024-01-01' from g`;
    await tx`insert into role_assignments (user_id, role_key, org_unit_id) select uid, 'employee', unit from g`;
    await tx`insert into shifts (employee_id, org_unit_id, starts_at, ends_at, break_minutes, status) select eid, unit, ${week}::date + d + interval '8 hours', ${week}::date + d + interval '16 hours', 60, 'published' from g, generate_series(0, 4) d`;
    await tx`insert into work_sessions (employee_id, org_unit_id, work_date, started_at, ended_at, status, source) select eid, unit, ${week}::date - 7 + d, ${week}::date - 7 + d + interval '8 hours', ${week}::date - 7 + d + interval '16 hours', 'closed', 'web' from g, generate_series(0, 4) d`;
    // the four profiles measured: employee 1, head of team, HR of a subsidiary, group founder
    await tx`insert into role_assignments (user_id, role_key, org_unit_id) select uid, 'department_head', unit from g where n = 2`;
    await tx`insert into role_assignments (user_id, role_key, org_unit_id) select uid, 'hr_manager', (select id from org_units where type = 'subsidiary' order by name limit 1) from g where n = 3`;
    await tx`insert into role_assignments (user_id, role_key, org_unit_id) select uid, 'founder', (select id from org_units where type = 'group') from g where n = 4`;
  });
  await sql`analyze`; console.log(`${people} people, ${people * 5} shifts, ${people * 5} sessions prepared in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  const who = async (n: number) => { const [u] = await sql<{ id: string }[]>`select id from users where email = ${`b${n}@bench.example`}`; return (await loadUser({ id: crypto.randomUUID(), user_id: u!.id, mfa_passed: true, last_seen_at: new Date() }))!; };
  const [emp, head, hr, founder] = [await who(1), await who(2), await who(3), await who(4)];
  const planning = await import("../src/server/planning"), employees = await import("../src/server/employees"), clock = await import("../src/server/clock"), analytics = await import("../src/server/analytics"), leave = await import("../src/server/leave");
  const [group] = await sql<{ id: string }[]>`select id from org_units where type = 'group'`; const end = new Date(Date.parse(week) + 6 * 86_400_000).toISOString().slice(0, 10), prev = new Date(Date.parse(week) - 7 * 86_400_000).toISOString().slice(0, 10);
  const cases: [string, () => Promise<unknown>][] = [["employee: my week", () => planning.myShifts(emp!, week, end)], ["employee: clock state", () => clock.clockState(emp!)], ["employee: balances", () => leave.balances(emp!, emp!.employeeId!)], ["manager: team planning + rules", () => planning.weekPlan(head!, head!.unitId!, week)], ["manager: team timesheets", () => clock.teamWeek(head!, head!.unitId!, prev)],
    ["HR subsidiary: employee list", () => employees.listEmployees(hr!, {})], ["founder: list of everyone", () => employees.listEmployees(founder!, {})], ["founder: search by name", () => employees.listEmployees(founder!, { q: "Bench4242" })], ["founder: group dashboard", () => analytics.dashboard(founder!, group!.id, prev, end)]];
  console.log("query".padEnd(34), "median".padStart(9), "slowest".padStart(9));
  for (const [name, fn] of cases) { const ms: number[] = []; for (let i = 0; i < 7; i++) { const s = performance.now(); await fn(); ms.push(performance.now() - s); } ms.sort((a, b) => a - b); console.log(name.padEnd(34), `${ms[3]!.toFixed(0)} ms`.padStart(9), `${ms[6]!.toFixed(0)} ms`.padStart(9)); }
  const s = performance.now(), N = 300; const ids = await sql<{ id: string }[]>`select id from users where email like 'b1%' limit ${N}`; await Promise.all(ids.map(({ id }) => asSystem((tx) => tx`select app.punch_for((select id from employees where user_id = ${id}), 'in', 'kiosk')`))); console.log(`${N} simultaneous clock-ins: ${(N / ((performance.now() - s) / 1000)).toFixed(0)} per second`);
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
