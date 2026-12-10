import { addMinutes, localDateStr, minutesOfDay, zonedToUtc, localParts, shiftDateStr } from "./time";

export type OpeningHours = Partial<Record<"mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun", [string, string][]>>;
const KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Interval = { start: Date; end: Date };

export function openWindows(hours: OpeningHours, dateStr: string, timeZone: string): Interval[] {
  const noon = zonedToUtc(dateStr, "12:00", timeZone);
  const wd = localParts(noon, timeZone).weekday;
  const ranges = hours[KEYS[wd - 1]!] ?? [];
  return ranges.map(([s, e]) => {
    const start = zonedToUtc(dateStr, s, timeZone);
    // "24:00" = next local midnight (23 h or 25 h after this midnight on DST days)
    const end = e === "24:00" ? zonedToUtc(shiftDateStr(dateStr, 1), "00:00", timeZone) : zonedToUtc(dateStr, e, timeZone);
    return { start, end };
  });
}

/**
 * Opening windows of the day before, the day and the day after, with touching windows merged
 * (e.g. 24/7: Mon 00:00–24:00 + Tue 00:00–24:00 = one window), so stays may cross local midnight.
 */
export function mergedWindows(hours: OpeningHours, dateStr: string, timeZone: string): Interval[] {
  const all = [-1, 0, 1].flatMap((d) => openWindows(hours, shiftDateStr(dateStr, d), timeZone)).sort((a, b) => a.start.getTime() - b.start.getTime());
  const out: Interval[] = [];
  for (const w of all) {
    const last = out[out.length - 1];
    if (last && w.start <= last.end) { if (w.end > last.end) last.end = w.end; }
    else out.push({ start: w.start, end: w.end });
  }
  return out;
}

export function isOpenAt(hours: OpeningHours, at: Date, timeZone: string, durationMin = 0): boolean {
  const ds = localDateStr(at, timeZone);
  const end = addMinutes(at, durationMin);
  return mergedWindows(hours, ds, timeZone).some((w) => at >= w.start && end <= w.end);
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
  const merged = mergedWindows(opts.hours, opts.dateStr, opts.timeZone);
  for (const w of openWindows(opts.hours, opts.dateStr, opts.timeZone)) {
    // starts stay on this local day; the stay itself may run on into a contiguous window (overnight, 24 h)
    const outer = merged.find((m) => m.start <= w.start && w.start < m.end) ?? w;
    for (let t = w.start; t < w.end && addMinutes(t, opts.durationMin) <= outer.end; t = addMinutes(t, step)) {
      if (t < earliest) continue;
      const iv = { start: t, end: addMinutes(t, opts.durationMin + opts.bufferMin) };
      if (!opts.busy.some((b) => overlaps(iv, b))) out.push(t);
    }
  }
  return out;
}

export { minutesOfDay };
