import { dbReady } from "@/server/cron";
import { json } from "@/server/api";
export const dynamic = "force-dynamic";
export async function GET() { try { return (await dbReady()) ? json({ status: "ok" }) : json({ status: "not_migrated" }, 503); } catch { return json({ status: "database_unavailable" }, 503); } }
