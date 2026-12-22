import { addDays, DAY_MS, localDate, weekStart, zoned } from "./time";

export type LaborRules = {
  min_daily_rest_minutes: number; min_weekly_rest_minutes: number; max_daily_minutes: number; max_weekly_minutes: number;
  break_after_minutes: number; min_break_minutes: number; max_days_per_week: number;
};
export type RuleShift = { id: string; startsAt: Date; endsAt: Date; breakMinutes: number };
export type PersonContext = { contractWeeklyMinutes: number | null; hireDate: string; endDate: string | null; absences: { start: string; end: string; kind: "leave" | "unavailable" }[] };
export type Violation = { code: "daily_rest" | "weekly_rest" | "daily_max" | "weekly_max" | "break" | "days_per_week" | "on_leave" | "not_employed" | "unavailable" | "overtime"; severity: "blocking" | "warning"; date: string; value?: number; limit?: number; shiftIds: string[] };

const mins = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 60_000);

/**
 * Checks one person's shifts for the ISO week starting `week`. `shifts` must also contain the neighbouring days
 * (a week on each side) so that rest across week boundaries is measured. Pure function: no AI, every alert is explainable.
 */
export function checkWeek(shifts: RuleShift[], week: string, tz: string, r: LaborRules, p: PersonContext): Violation[] {
  const out: Violation[] = [];
  const all = [...shifts].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  // a "work day" is the local date on which the shift starts: split shifts belong together, night shifts to their first day
  const days = new Map<string, RuleShift[]>();
  for (const s of all) { const d = localDate(s.startsAt, tz); days.set(d, [...(days.get(d) ?? []), s]); }
  const net = (list: RuleShift[]) => list.reduce((n, s) => n + mins(s.startsAt, s.endsAt) - s.breakMinutes, 0);
  const inWeek = [...days.keys()].filter((d) => weekStart(d) === week);
  const ids = (list: RuleShift[]) => list.map((s) => s.id);
  if (!inWeek.length) return out;

  const sorted = [...days.keys()].sort();
  for (const d of inWeek) {
    const list = days.get(d)!;
    const total = net(list);
    if (total > r.max_daily_minutes) out.push({ code: "daily_max", severity: "blocking", date: d, value: total, limit: r.max_daily_minutes, shiftIds: ids(list) });
    for (const s of list) {
      if (mins(s.startsAt, s.endsAt) > r.break_after_minutes && s.breakMinutes < r.min_break_minutes)
        out.push({ code: "break", severity: "blocking", date: d, value: s.breakMinutes, limit: r.min_break_minutes, shiftIds: [s.id] });
    }
    const prev = sorted[sorted.indexOf(d) - 1];
    if (prev) {
      const end = new Date(Math.max(...days.get(prev)!.map((s) => s.endsAt.getTime())));
      const rest = mins(end, list[0]!.startsAt);
      if (rest < r.min_daily_rest_minutes) out.push({ code: "daily_rest", severity: "blocking", date: d, value: Math.max(0, rest), limit: r.min_daily_rest_minutes, shiftIds: ids(list) });
    }
    if (d < p.hireDate || (p.endDate && d > p.endDate)) out.push({ code: "not_employed", severity: "blocking", date: d, shiftIds: ids(list) });
    for (const a of p.absences) if (d >= a.start && d <= a.end)
      out.push({ code: a.kind === "leave" ? "on_leave" : "unavailable", severity: a.kind === "leave" ? "blocking" : "warning", date: d, shiftIds: ids(list) });
  }

  const weekShifts = inWeek.flatMap((d) => days.get(d)!);
  const total = net(weekShifts);
  if (total > r.max_weekly_minutes) out.push({ code: "weekly_max", severity: "blocking", date: week, value: total, limit: r.max_weekly_minutes, shiftIds: ids(weekShifts) });
  else if (p.contractWeeklyMinutes !== null && total > p.contractWeeklyMinutes) out.push({ code: "overtime", severity: "warning", date: week, value: total - p.contractWeeklyMinutes, limit: p.contractWeeklyMinutes, shiftIds: ids(weekShifts) });
  if (inWeek.length > r.max_days_per_week) out.push({ code: "days_per_week", severity: "blocking", date: week, value: inWeek.length, limit: r.max_days_per_week, shiftIds: ids(weekShifts) });

  // weekly rest: one uninterrupted period of the required length, at least 24 h of which falls inside this week
  const from = zoned(week, "00:00", tz).getTime(), to = zoned(addDays(week, 7), "00:00", tz).getTime();
  let best = 0, ok = false;
  for (let i = 0; i <= all.length; i++) {
    const a = i === 0 ? -Infinity : Math.max(...all.slice(0, i).map((s) => s.endsAt.getTime()));
    const b = i === all.length ? Infinity : all[i]!.startsAt.getTime();
    const inside = Math.min(b, to) - Math.max(a, from);
    if (inside <= 0) continue;
    const length = Math.min((b - a) / 60_000, 100_000);
    best = Math.max(best, length);
    if (inside >= DAY_MS && length >= r.min_weekly_rest_minutes) ok = true;
  }
  if (!ok) out.push({ code: "weekly_rest", severity: "blocking", date: week, value: Math.round(Math.min(best, r.min_weekly_rest_minutes - 1)), limit: r.min_weekly_rest_minutes, shiftIds: ids(weekShifts) });
  return out;
}
