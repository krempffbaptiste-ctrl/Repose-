import { getCurrentUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { ordersCsv } from "@/server/connect/admin";
import { ConnectError } from "@/server/connect/catalog";

export async function GET() {
  const u = await getCurrentUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`csv:${u.id}`, 20, 3600))) return new Response("Too many requests", { status: 429 });
  try {
    return new Response("\uFEFF" + (await ordersCsv(u.id)), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ripose-connect-orders-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof ConnectError) return new Response("Forbidden", { status: 403 });
    throw e;
  }
}
