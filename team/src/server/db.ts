import "server-only";
import postgres from "postgres";
import { env } from "./env";

export type Sql = postgres.Sql;
export type Tx = postgres.TransactionSql;

const g = globalThis as unknown as { __teamSql?: Sql };
const isoDate = { to: 1082, from: [1082], serialize: (v: string) => v, parse: (v: string) => v };

/** Privileged connection (table owner): RLS is bypassed. System use only. */
export const sql: Sql = g.__teamSql ?? (postgres(env.DATABASE_URL, {
  max: process.env.VERCEL ? 3 : 10,
  prepare: !/-pooler\.|pgbouncer=true/.test(env.DATABASE_URL),
  idle_timeout: 20,
  transform: { undefined: null },
  onnotice: () => {},
  types: { isoDate }, // calendar dates stay "YYYY-MM-DD" strings: no timezone shift
}) as unknown as Sql);
if (process.env.NODE_ENV !== "production") g.__teamSql = sql;

/** Run queries as a user, with Row Level Security enforced by the unprivileged role. */
export async function withUser<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin(async (tx) => {
    await tx`select set_config('app.user_id', ${userId}, true)`;
    await tx.unsafe("set local role ripose_team_app");
    return fn(tx);
  }) as Promise<T>;
}

/** Privileged transaction, RLS bypassed. Auth internals, kiosk, cron, seeding only. */
export async function asSystem<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return sql.begin((tx) => fn(tx)) as Promise<T>;
}

/**
 * Inside a withUser() transaction, run side effects the user may not perform directly
 * (notify a colleague, start a workflow) AFTER the authorised write succeeded — all or nothing.
 */
export async function elevated<T>(tx: Tx, fn: (tx: Tx) => Promise<T>): Promise<T> {
  await tx.unsafe("reset role");
  const r = await fn(tx);
  await tx.unsafe("set local role ripose_team_app");
  return r;
}
