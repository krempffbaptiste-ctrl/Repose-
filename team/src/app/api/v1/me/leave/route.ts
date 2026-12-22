import { z } from "zod";
import { apiUser, handle } from "@/server/api";
import { DomainError } from "@/server/errors";
import { balances, myLeave, requestLeave } from "@/server/leave";
import { isIsoDate } from "@/lib/time";
const date = z.string().refine(isIsoDate);
export const GET = (req: Request) => handle(async () => { const u = await apiUser(req); if (!u.employeeId) throw new DomainError("not_active"); const [b, l] = await Promise.all([balances(u, u.employeeId), myLeave(u)]);
  return { balances: b.map((x) => ({ type: x.leave_type, available: x.available, pending: x.pending })), requests: l.requests.map((r) => ({ id: r.id, type: r.leave_type, start: r.start_date, end: r.end_date, days: Number(r.days), status: r.status })) }; });
export const POST = (req: Request) => handle(async () => { const u = await apiUser(req); return requestLeave(u, z.object({ type: z.string().max(20), start: date, end: date, halfDay: z.boolean().default(false), note: z.string().max(500).nullable().default(null) }).parse(await req.json())); });
