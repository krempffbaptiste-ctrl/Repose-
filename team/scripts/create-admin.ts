/* First real administrator of an empty installation: npm run admin:create -- <email> "<first>" "<last>" "<group name>" */
try { process.loadEnvFile(".env"); } catch { /* environment only */ }
async function main() {
  const [email, first, last, groupName] = process.argv.slice(2);
  if (!email || !first || !last || !groupName) throw new Error('Usage: npm run admin:create -- <email> "<first name>" "<last name>" "<group name>"');
  const { asSystem, sql } = await import("../src/server/db");
  const { createAccount } = await import("../src/server/employees");
  const url = await asSystem(async (tx) => {
    if ((await tx`select 1 from role_assignments where role_key = 'founder' limit 1`).length) throw new Error("A main administrator already exists: use the Accounts page.");
    let [g] = await tx<{ id: string }[]>`select id from org_units where type = 'group' limit 1`;
    [g] = g ? [g] : await tx<{ id: string }[]>`insert into org_units (type, name, country, timezone, currency, path) values ('group', ${groupName}, 'FR', 'Europe/Paris', 'EUR', ''::ltree) returning id`;
    const [e] = await tx<{ id: string }[]>`insert into employees (first_name, last_name, job_title, job_family, org_unit_id, hire_date) values (${first}, ${last}, 'Fondateur', 'management', ${g!.id}, current_date) returning id`;
    const link = await createAccount(tx, e!.id, email, "fr", null);
    await tx`insert into role_assignments (user_id, role_key, org_unit_id) select user_id, 'founder', ${g!.id} from employees where id = ${e!.id}`;
    return link;
  });
  await sql.end();
  console.log(`Activation link (single use, 7 days):\n${url}`);
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
