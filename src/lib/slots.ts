import { addMinutes, localDateStr, minutesOfDay, zonedToUtc, localParts } from "./time";

export type OpeningHours = Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", [string, string][]>>;
const KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Interval = { start: Date; end: Date };

export function openWindows(hours: OpeningHours, dateStr: string, timeZone: string): Interval[] {
  const noon = zonedToUtc(dateStr, "12:00", timeZone);
  const wd = localParts(noon, timeZone).weekday;
  const ranges = hours[KEYS[wd - 1]!] ?? [];
  return ranges.map(([s, e]) => {
    const start = zonedToUtc(dateStr, s, timeZone);
    const end = e === "24:00" ? addMinutes(zonedToUtc(dateStr, "00:00", timeZone), 24 * 60) : zonedToUtc(dateStr, e, timeZone);
    return { start, end };
  });
}

export function isOpenAt(hours: OpeningHours, at: Date, timeZone: string, durationMin = 0): boolean {
  const ds = localDateStr(at, timeZone);
  const end = addMinutes(at, durationMin);
  return openWindows(hours, ds, timeZone).some((w) => at >= w.start && end <= w.end);
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/**
 * Candidate start times for an exclusive resource on a local date. A slot is free when
 * [start, end + buffer) does not overlap any busy interval and [start, end) fits opening hours.
 */
export function freeSlots(opts: { hours: OpeningHours; dateStr: string; timeZone: string; durationMin: number; bufferMin: number; stepMin?: number; busy: Interval[]; now?: Date; minLeadMin?: number }): Date[] {
  const step = opts.stepMin ?? 30;
  const now = opts.now ?? new Date();
  const earliest = addMinutes(now, opts.minLeadMin ?? 0);
  const out: Date[] = [];
  for (const w of openWindows(opts.hours, opts.dateStr, opts.timeZone)) {
    for (let t = w.start; addMinutes(t, opts.durationMin) <= w.end; t = addMinutes(t, step)) {
      if (t < earliest) continue;
      const iv = { start: t, end: addMinutes(t, opts.durationMin + opts.bufferMin) };
      if (!opts.busy.some((b) => overlaps(iv, b))) out.push(t);
    }
  }
  return out;
}

export { minutesOfDay };
