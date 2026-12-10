import { describe, expect, it } from "vitest";
import { freeSlots, isOpenAt } from "@/lib/slots";
import { zonedToUtc, localParts } from "@/lib/time";

const hours = { mon: [["08:00", "12:00"]], thu: [["08:00", "12:00"]], sun: [["00:00", "24:00"]] } as never;

describe("time", () => {
  it("converts Paris wall time to UTC across DST", () => {
    expect(zonedToUtc("2026-12-10", "09:00", "Europe/Paris").toISOString()).toBe("2026-12-10T08:00:00.000Z");
    expect(zonedToUtc("2026-07-10", "09:00", "Europe/Paris").toISOString()).toBe("2026-07-10T07:00:00.000Z");
    expect(zonedToUtc("2026-12-10", "09:00", "Asia/Tokyo").toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
  it("gives local weekday", () => expect(localParts(new Date("2026-12-10T12:00:00Z"), "Europe/Paris").weekday).toBe(4));
});

describe("freeSlots", () => {
  const now = new Date("2026-12-01T00:00:00Z");
  it("respects opening hours, duration and cleaning buffer", () => {
    const slots = freeSlots({ hours, dateStr: "2026-12-10", timeZone: "Europe/Paris", durationMin: 60, bufferMin: 15, busy: [], now });
    expect(slots.map((s) => s.toISOString())).toEqual([
      "2026-12-10T07:00:00.000Z", "2026-12-10T07:30:00.000Z", "2026-12-10T08:00:00.000Z",
      "2026-12-10T08:30:00.000Z", "2026-12-10T09:00:00.000Z", "2026-12-10T09:30:00.000Z", "2026-12-10T10:00:00.000Z",
    ]);
  });
  it("excludes slots overlapping busy intervals (buffer included)", () => {
    const busy = [{ start: new Date("2026-12-10T09:00:00Z"), end: new Date("2026-12-10T10:15:00Z") }];
    const slots = freeSlots({ hours, dateStr: "2026-12-10", timeZone: "Europe/Paris", durationMin: 60, bufferMin: 15, busy, now }).map((s) => s.toISOString());
    expect(slots).not.toContain("2026-12-10T08:00:00.000Z"); // 08:00-09:15 overlaps 09:00
    expect(slots).toContain("2026-12-10T07:30:00.000Z"); // ends 08:45 incl buffer
    expect(slots).not.toContain("2026-12-10T10:00:00.000Z");
  });
  it("closed days yield no slots; 24h days work", () => {
    expect(freeSlots({ hours, dateStr: "2026-12-08", timeZone: "Europe/Paris", durationMin: 60, bufferMin: 0, busy: [], now })).toHaveLength(0);
    expect(isOpenAt(hours, new Date("2026-12-13T22:00:00Z"), "Europe/Paris", 60)).toBe(true);
  });
});
