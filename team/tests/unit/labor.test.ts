import { describe, expect, it } from "vitest";
import { checkWeek, type LaborRules, type PersonContext, type RuleShift } from "@/lib/labor";
import { shiftInterval } from "@/lib/time";

const FR: LaborRules = { min_daily_rest_minutes: 660, min_weekly_rest_minutes: 2100, max_daily_minutes: 600, max_weekly_minutes: 2880, break_after_minutes: 360, min_break_minutes: 20, max_days_per_week: 6 };
const ctx: PersonContext = { contractWeeklyMinutes: 2100, hireDate: "2020-01-01", endDate: null, absences: [] };
let n = 0;
const s = (d: string, a: string, b: string, breakMinutes = 60): RuleShift => ({ id: `s${n++}`, breakMinutes, ...shiftInterval(d, a, b, "Europe/Paris") });
const W = "2026-06-01"; // a Monday
const codes = (list: RuleShift[], c = ctx, week = W) => checkWeek(list, week, "Europe/Paris", FR, c).map((v) => v.code).sort();
const five = ["01", "02", "03", "04", "05"].map((d) => s(`2026-06-${d}`, "09:00", "17:00"));

describe("working-time rules", () => {
  it("accepts an ordinary 35 h week", () => expect(codes(five)).toEqual([]));
  it("requires 11 h between two days, exactly 11 h being enough", () => {
    expect(codes([s("2026-06-01", "14:00", "22:00"), s("2026-06-02", "09:00", "15:00")])).toEqual([]);
    expect(codes([s("2026-06-01", "14:00", "22:30"), s("2026-06-02", "09:00", "15:00")])).toEqual(["daily_rest"]);
  });
  it("sees rest across the week boundary (Sunday night to Monday)", () => {
    const prev = s("2026-05-31", "16:00", "23:30"), mon = s("2026-06-01", "07:00", "12:00", 0);
    expect(codes([prev, mon])).toContain("daily_rest");
  });
  it("counts split shifts of a day together and night shifts on their first day", () => {
    expect(codes([s("2026-06-01", "07:00", "13:00", 0), s("2026-06-01", "15:00", "20:00", 0)])).toEqual(["daily_max"]);
    expect(codes([s("2026-06-01", "21:00", "06:00", 30), s("2026-06-02", "21:00", "06:00", 30)])).toEqual([]);
  });
  it("measures real elapsed time on clock-change nights", () => {
    // 25 Oct 2026: 02:00-03:00 happens twice in Paris, so 21:00 → 06:00 lasts 10 h
    const night = s("2026-10-24", "21:00", "06:00", 0);
    expect((night.endsAt.getTime() - night.startsAt.getTime()) / 3_600_000).toBe(10);
  });
  it("requires a break beyond 6 h", () => {
    expect(codes([s("2026-06-01", "09:00", "15:00", 0)])).toEqual([]);
    expect(codes([s("2026-06-01", "09:00", "15:30", 10)])).toEqual(["break"]);
  });
  it("flags the 48 h maximum, 7 days and missing weekly rest", () => {
    const seven = ["01", "02", "03", "04", "05", "06", "07"].map((d) => s(`2026-06-${d}`, "09:00", "17:00", 60));
    expect(codes(seven)).toEqual(["days_per_week", "weekly_max", "weekly_rest"]);
  });
  it("credits a weekly rest that straddles two weeks to the week holding 24 h of it", () => {
    const sixDays = ["01", "02", "03", "04", "05", "06"].map((d) => s(`2026-06-${d}`, "09:00", "15:00", 0));
    expect(codes([...sixDays, s("2026-06-08", "09:00", "15:00", 0)])).toEqual(["overtime"]); // Sat 15:00 → Mon 09:00 = 42 h
    expect(codes([...sixDays, s("2026-06-07", "20:00", "23:00", 0)])).toContain("weekly_rest");
  });
  it("blocks leave and out-of-contract days, only warns for unavailability and overtime", () => {
    const c: PersonContext = { ...ctx, endDate: "2026-06-04", absences: [{ start: "2026-06-02", end: "2026-06-02", kind: "leave" }, { start: "2026-06-03", end: "2026-06-03", kind: "unavailable" }] };
    const v = checkWeek(five, W, "Europe/Paris", FR, { ...c, contractWeeklyMinutes: 1200 });
    expect(Object.fromEntries(v.map((x) => [x.code, x.severity]))).toEqual({ on_leave: "blocking", unavailable: "warning", not_employed: "blocking", overtime: "warning" });
  });
});
