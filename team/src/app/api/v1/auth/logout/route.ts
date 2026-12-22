import { apiUser, handle } from "@/server/api";
import { sql } from "@/server/db";
export const POST = (req: Request) => handle(async () => { const u = await apiUser(req); await sql`update sessions set revoked_at = now() where id = ${u.sessionId}`; return { ok: true }; });
