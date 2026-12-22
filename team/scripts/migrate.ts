/* Versioned SQL migrations runner. Usage: tsx scripts/migrate.ts [--reset] */
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// migrations need a direct (non-pooled) connection when the platform provides one
try { process.loadEnvFile(".env"); } catch { /* no .env: use the environment */ }
const url = process.env.DATABASE_URL_UNPOOLED || process.env.POSTGRES_URL_NON_POOLING || process.env.DATABASE_URL || process.env.POSTGRES_URL || "postgres://postgres@localhost:5432/ripose_team";
const reset = process.argv.includes("--reset");

async function main() {
  const dbName = new URL(url).pathname.slice(1);
  if (reset) {
    if (process.env.NODE_ENV === "production") throw new Error("Refusing --reset in production");
    if (!["localhost", "127.0.0.1", "::1"].includes(new URL(url).hostname.replace(/[\[\]]/g, ""))) throw new Error("Refusing --reset on a remote database: it erases everything");
    const admin = postgres(url.replace(/\/[^/]*$/, "/postgres"), { onnotice: () => {} });
    await admin.unsafe(`drop database if exists "${dbName}" with (force)`);
    await admin.unsafe(`create database "${dbName}"`);
    await admin.end();
  }
  const sql = postgres(url, { onnotice: () => {} });
  await sql`create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())`;
  const applied = new Set((await sql<{ version: string }[]>`select version from schema_migrations`).map((r) => r.version));
  const dir = join(process.cwd(), "db", "migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (applied.has(f)) continue;
    const content = readFileSync(join(dir, f), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(content);
      await tx`insert into schema_migrations (version) values (${f})`;
    });
    console.log(`applied ${f}`);
  }
  // without this right every signed-in request would be refused: stop the deployment here, not in front of users
  const [r] = await sql<{ ok: boolean }[]>`select pg_has_role(current_user, 'ripose_team_app', 'SET') ok`;
  if (!r!.ok) throw new Error("This database account cannot act as ripose_team_app. As an administrator, run: grant ripose_team_app to <account> with set true");
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
