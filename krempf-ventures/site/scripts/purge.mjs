// Purge RGPD : supprime les dossiers sans accompagnement et messages sans contact depuis 3 ans. À planifier chaque mois.
import { sql } from "./_db.mjs";
const d = await sql`delete from dossiers where accompanied_since is null and last_contact_at < now() - interval '3 years' returning id`;
const m = await sql`delete from messages where created_at < now() - interval '3 years' returning id`;
await sql`delete from audit_logs where created_at < now() - interval '1 year'`;
await sql`delete from sessions where expires_at < now()`;
await sql`delete from invitations where expires_at < now() - interval '30 days'`;
await sql`delete from rate_limits where reset_at < now()`;
await sql`delete from users u where role = 'entrepreneur' and not exists (select 1 from dossiers where user_id = u.id)`;
console.log(`${d.length} dossier(s) et ${m.length} message(s) supprimés`);
await sql.end();
