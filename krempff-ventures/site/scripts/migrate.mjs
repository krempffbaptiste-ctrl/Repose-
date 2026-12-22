// Applique les fichiers numérotés de db/migrations, chacun une seule fois et dans une transaction.
import { readdirSync, readFileSync } from "node:fs";
import { sql } from "./_db.mjs";
await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
const done = new Set((await sql`select name from schema_migrations`).map((r) => r.name));
for (const f of readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(f)) continue;
  await sql.begin(async (tx) => {
    await tx.unsafe(readFileSync(`db/migrations/${f}`, "utf8"));
    await tx`insert into schema_migrations (name) values (${f})`;
  });
  console.log("migration appliquée :", f);
}
await sql.end();
