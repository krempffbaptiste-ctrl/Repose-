import { addDays, isoWeekday } from "./time";
/** Days deducted for a leave: Monday–Friday or Monday–Saturday, public holidays excluded. */
export function leaveDays(start: string, end: string, count: "mon_fri" | "mon_sat", holidays: Set<string>, halfDay: boolean): number {
  let n = 0;
  for (let d = start; d <= end; d = addDays(d, 1)) if (isoWeekday(d) <= (count === "mon_fri" ? 5 : 6) && !holidays.has(d)) n++;
  return halfDay && n === 1 ? 0.5 : n;
}
