import { describe, expect, it } from "vitest";
import { freeSlots, isOpenAt, mergedWindows, openWindows } from "@/lib/slots";
import { zonedToUtc } from "@/lib/time";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const h247 = Object.fromEntries(DAYS.map((d) => [d, [["00:00", "24:00"]]])) as never;
const dayHours = Object.fromEntries(DAYS.map((d) => [d, [["06:00", "23:00"]]])) as never;
const TZ = "Europe/Paris";
const now = new Date("2026-01-01T00:00:00Z");

describe("stays across local midnight (#12)", () => {
  it("allows an 8 h overnight sleep from 22:00 at a 24/7 location", () => {
    expect(isOpenAt(h247, zonedToUtc("2026-12-10", "22:00", TZ), TZ, 8 * 60)).toBe(true);
  });
  it("allows a 24 h locker starting mid-afternoon at a 24/7 location", () => {
    expect(isOpenAt(h247, zonedToUtc("2026-12-10", "15:30", TZ), TZ, 24 * 60)).toBe(true);
    const slots = freeSlots({ hours: h247, dateStr: "2026-12-10", timeZone: TZ, durationMin: 24 * 60, bufferMin: 0, busy: [], now });
    expect(slots.length).toBe(48); // every 30 min of the day, not only 00:00
  });
  it("offers 22:00 + 8 h overnight slots, all starting on the requested day", () => {
    const slots = freeSlots({ hours: h247, dateStr: "2026-12-10", timeZone: TZ, durationMin: 8 * 60, bufferMin: 15, busy: [], now });
    expect(slots.map((s) => s.toISOString())).toContain(zonedToUtc("2026-12-10", "22:00", TZ).toISOString());
    expect(slots.at(-1)!.toISOString()).toBe(zonedToUtc("2026-12-10", "23:30", TZ).toISOString());
  });
  it("still refuses to cross a real closing time", () => {
    expect(isOpenAt(dayHours, zonedToUtc("2026-12-10", "22:00", TZ), TZ, 90)).toBe(false);
    const slots = freeSlots({ hours: dayHours, dateStr: "2026-12-10", timeZone: TZ, durationMin: 90, bufferMin: 0, busy: [], now });
    expect(slots.at(-1)!.toISOString()).toBe(zonedToUtc("2026-12-10", "21:30", TZ).toISOString());
  });
  it("merges consecutive 24 h days into one window", () => {
    const w = mergedWindows(h247, "2026-12-10", TZ);
    expect(w).toHaveLength(1);
    expect(w[0]!.end.getTime() - w[0]!.start.getTime()).toBe(3 * 24 * 3600_000);
  });
  it("respects busy intervals on the next day", () => {
    const busy = [{ start: zonedToUtc("2026-12-11", "02:00", TZ), end: zonedToUtc("2026-12-11", "04:00", TZ) }];
    expect(freeSlots({ hours: h247, dateStr: "2026-12-10", timeZone: TZ, durationMin: 8 * 60, bufferMin: 0, busy, now }).map((s) => s.toISOString()))
      .not.toContain(zonedToUtc("2026-12-10", "22:00", TZ).toISOString());
  });
});

describe("24:00 closing on DST days (#13)", () => {
  it("23-hour day (spring forward): closes at local midnight, not 01:00", () => {
    const [w] = openWindows(h247, "2027-03-28", TZ);
    expect(w!.end.toISOString()).toBe("2027-03-28T22:00:00.000Z"); // 00:00 CEST on the 29th
    expect(w!.end.getTime() - w!.start.getTime()).toBe(23 * 3600_000);
  });
  it("25-hour day (fall back): keeps the last hour", () => {
    const [w] = openWindows(h247, "2026-10-25", TZ);
    expect(w!.end.toISOString()).toBe("2026-10-25T23:00:00.000Z"); // 00:00 CET on the 26th
    expect(w!.end.getTime() - w!.start.getTime()).toBe(25 * 3600_000);
  });
});
