import "server-only";

/** Business error: `code` is translated by the UI through the `err.*` messages. */
export class DomainError extends Error {
  constructor(readonly code: string) { super(code); this.name = "DomainError"; }
}
const CONSTRAINTS: Record<string, string> = {
  shifts_no_overlap: "shift_overlap", leave_no_overlap: "leave_overlap", shift_requests_one: "already_exists", users_email: "email_taken",
};
/** Translates database refusals into business codes. Returns null for unexpected errors (to be rethrown). */
export function errorCode(e: unknown): string | null {
  if (e instanceof DomainError) return e.code;
  const pg = e as { code?: string; constraint_name?: string; message?: string };
  if (typeof pg?.code !== "string") return null;
  if (pg.code === "P0001" && /^[a-z_]+$/.test(pg.message ?? "")) return pg.message!;
  if (pg.constraint_name && CONSTRAINTS[pg.constraint_name]) return CONSTRAINTS[pg.constraint_name]!;
  if (pg.code === "42501") return "forbidden"; // RLS / privilege refusal
  if (pg.code === "23505") return "already_exists";
  if (["22P02", "22007", "22008", "23514", "23502", "22001"].includes(pg.code)) return "invalid";
  return null;
}
