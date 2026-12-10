import "server-only";
import postgres from "postgres";
import { env } from "./env";

export type Sql = postgres.Sql;
export type Tx = postgres.TransactionSql;

const globalForDb = globalThis as unknown as { __riposeSql?: Sql };

/** Privileged connection (table owner). RLS is bypassed: system use only. */
export const sql: Sql =
  globalForDb.__riposeSql ??
  postgres(env.DATABASE_URL, {
    max: 10,
    idle_timeout: 20,
    transform: { undefined: null },
    onnotice: () => {},
  });
if (process.env.NODE_ENV !== "production") globalForDb.__riposeSql = sql;

/**
 * Run queries as a given user (or anonymous when null) with Row Level Security enforced.
 * The transaction switches to the non-privileged `ripose_app` role.
 */
export async function withUser<T>(userId: string | null, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    await tx`select set_config('app.user_id', ${userId ?? ""}, true)`;
    await tx.unsafe("set local role ripose_app");
    return fn(tx);
  }) as Promise<T>;
}

/** Privileged transaction — RLS bypassed. Only for trusted server-side flows. */
export async function asSystem<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin((tx) => fn(tx)) as Promise<T>;
}
