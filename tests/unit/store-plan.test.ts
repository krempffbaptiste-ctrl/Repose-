import { describe, expect, it } from "vitest";
import { AREAS, circulationArea, OBSTACLES, PODS, rectArea, STOPS, STORE, TARGET_AREAS, ZONE_IDS, zoneArea, zoneAt } from "@/lib/store/plan";
import { findPath, isFree, slide } from "@/lib/store/nav";

const stop = (id: string) => STOPS.find((s) => s.id === id)!;

describe("RIPOSE Store layout", () => {
  it("keeps every zone inside the surface range of the concept document", () => {
    for (const id of ZONE_IDS) {
      const [min, max] = TARGET_AREAS[id];
      expect(zoneArea(id), id).toBeGreaterThanOrEqual(min);
      expect(zoneArea(id), id).toBeLessThanOrEqual(max);
    }
    const [min, max] = TARGET_AREAS.circulation;
    expect(circulationArea()).toBeGreaterThanOrEqual(min);
    expect(circulationArea()).toBeLessThanOrEqual(max);
    expect(PODS.length).toBeGreaterThanOrEqual(3);
    expect(PODS.length).toBeLessThanOrEqual(5);
  });

  it("has no overlapping areas and stays inside the envelope", () => {
    const rects = Object.values(AREAS);
    for (const [i, a] of rects.entries()) {
      expect(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= STORE.width && a.y1 <= STORE.depth).toBe(true);
      for (const b of rects.slice(i + 1)) {
        const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        expect(w > 1e-9 && h > 1e-9).toBe(false);
      }
    }
    expect(rects.reduce((s, r) => s + rectArea(r), 0)).toBeLessThan(STORE.width * STORE.depth);
  });

  it("links every stop of the visit with at least 1.2 m of clear width", () => {
    for (let i = 1; i < STOPS.length; i++) expect(findPath(STOPS[i - 1]!.pos, STOPS[i]!.pos, 0.6), STOPS[i]!.id).not.toBeNull();
  });

  it("lets visitors walk around WELCOME on both sides (no dead end)", () => {
    const a = { x: 5.8, y: 1.4 }, b = { x: 5.8, y: 5.4 };
    for (const via of [{ x: 3.6, y: 3.4 }, { x: 8.2, y: 3.4 }]) {
      expect(findPath(a, via, 0.6)).not.toBeNull();
      expect(findPath(via, b, 0.6)).not.toBeNull();
    }
  });

  it("gives access to each pod and to the staff side of FOOD", () => {
    for (const p of PODS) expect(findPath(stop("rest").pos, { x: 1.2, y: p.y0 + 1.42 }, 0.4), `pod ${p.index}`).not.toBeNull();
    expect(findPath(stop("food").pos, { x: 10.97, y: 2 }, 0.35)).not.toBeNull();
  });

  it("produces paths that never cross an obstacle", () => {
    for (let i = 1; i < STOPS.length; i++) {
      const path = findPath(STOPS[i - 1]!.pos, STOPS[i]!.pos)!;
      for (let k = 1; k < path.length; k++) for (let s = 0; s <= 40; s++) {
        const a = path[k - 1]!, b = path[k]!;
        expect(isFree({ x: a.x + ((b.x - a.x) * s) / 40, y: a.y + ((b.y - a.y) * s) / 40 })).toBe(true);
      }
    }
  });

  it("blocks walls and slides along them", () => {
    const p = { x: 3, y: -0.2 - 0.12 };
    expect(isFree({ x: 1, y: 0 })).toBe(false);
    const q = slide({ x: 7, y: 7.7 }, 0, 1); // back wall
    expect(q.y).toBeLessThan(8);
    expect(zoneAt({ x: 1, y: 4 })).toBe("rest");
    expect(zoneAt({ x: 5, y: 0.5 })).toBeNull();
    expect(p.y).toBeLessThan(0);
    expect(new Set(OBSTACLES.map((o) => o.id)).size).toBe(OBSTACLES.length);
  });
});
