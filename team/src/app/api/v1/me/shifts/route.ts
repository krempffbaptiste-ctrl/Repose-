import { apiUser, handle } from "@/server/api";
import { DomainError } from "@/server/errors";
import { myShifts } from "@/server/planning";
import { addDays, daysBetween, isIsoDate, today } from "@/lib/time";
export const GET = (req: Request) => handle(async () => { const u = await apiUser(req); const q = new URL(req.url).searchParams; const from = q.get("from") ?? today(u.timezone), to = q.get("to") ?? addDays(today(u.timezone), 27);
  if (!isIsoDate(from) || !isIsoDate(to) || to < from || daysBetween(from, to) > 366) throw new DomainError("invalid");
  return { shifts: (await myShifts(u, from, to)).map((s) => ({ id: s.id, unit: s.unit_name, startsAt: s.starts_at, endsAt: s.ends_at, timezone: s.timezone, breakMinutes: s.break_minutes, note: s.note })) }; });
