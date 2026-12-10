import { getCurrentUser } from "@/server/auth";
import { AdminError, bookingsCsv } from "@/server/admin";
import { rateLimit } from "@/server/rate-limit";
import { parseFilters } from "../../filters";

export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`csv:${u.id}`, 20, 3600))) return new Response("Too many requests", { status: 429 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  try {
    const csv = await bookingsCsv(u.id, parseFilters(sp));
    return new Response("﻿" + csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="ripose-bookings-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof AdminError) return new Response("Forbidden", { status: 403 });
    throw e;
  }
}
