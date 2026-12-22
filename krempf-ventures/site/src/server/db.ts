import "server-only";
import postgres from "postgres";

const g = globalThis as unknown as { __kvSql?: postgres.Sql };

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manquante (voir .env.example)");
  return postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX) || (process.env.VERCEL ? 3 : 10),
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
}
/** Connexion paresseuse : `next build` n'exige pas de base de données. */
export const db = () => (g.__kvSql ??= connect());
