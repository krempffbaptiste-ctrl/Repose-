/**
 * RIPOSE Store — illustrative 12 m × 8 m pilot layout (concept document §3 and §10).
 * Single source of truth for the 2D plan, the 3D scene, collisions and the guided tour.
 *
 * Plan coordinates, in metres: x = left → right seen from the concourse, y = depth from the
 * façade (0) to the back wall (8). Negative y is the airport / station concourse.
 * Every dimension is a design hypothesis, not a construction drawing.
 */
export type ZoneId = "welcome" | "rest" | "food" | "wellness" | "mind";
export type AreaId = ZoneId | "reserve";
export type Point = { x: number; y: number };
export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Circle = { cx: number; cy: number; r: number };
export type Obstacle = (Rect | Circle) & { id: string };

export const STORE = { width: 12, depth: 8, height: 3.2 } as const;
export const ZONE_IDS: ZoneId[] = ["welcome", "rest", "food", "wellness", "mind"];

export const AREAS: Record<AreaId, Rect> = {
  rest: { x0: 0, y0: 0, x1: 3.4, y1: 8 },
  welcome: { x0: 4, y0: 1.5, x1: 7.6, y1: 5 },
  food: { x0: 8.2, y0: 0, x1: 12, y1: 4 },
  reserve: { x0: 9.2, y0: 4, x1: 12, y1: 4.9 },
  mind: { x0: 8.6, y0: 4.9, x1: 12, y1: 8 },
  wellness: { x0: 3.4, y0: 5, x1: 8.6, y1: 8 },
};

/** Indicative surfaces of the concept document (§3), in m². The last line groups circulation, storage and technical space. */
export const TARGET_AREAS: Record<ZoneId | "circulation", [number, number]> = {
  welcome: [12, 15], rest: [25, 30], food: [14, 18], wellness: [14, 18], mind: [10, 12], circulation: [10, 15],
};

export const rectArea = (r: Rect) => (r.x1 - r.x0) * (r.y1 - r.y0);
export const zoneArea = (id: ZoneId) => rectArea(AREAS[id]);
/** Everything that is not one of the five zones: circulation + storage / technical room. */
export const circulationArea = () => STORE.width * STORE.depth - ZONE_IDS.reduce((s, id) => s + zoneArea(id), 0);

export const DOORS = { entry: { x0: 3.6, x1: 5.4 }, exit: { x0: 6.4, x1: 8.2 } } as const;

export const POD = { count: 4, pitch: 1.95, y0: 0.1, depth: 2.2, wall: 0.08, doorFrom: 0.97, height: 2.4 } as const;
export const PODS = Array.from({ length: POD.count }, (_, i) => ({
  index: i,
  y0: POD.y0 + i * POD.pitch,
  y1: POD.y0 + (i + 1) * POD.pitch,
  kind: i % 2 === 0 ? ("bed" as const) : ("recliner" as const),
}));

export const DESK = { cx: 5.8, cy: 3.4, r: 1.15 } as const;
export const KIOSK: Rect = { x0: 5.75, y0: 0.15, x1: 6.05, y1: 0.65 };
export const FOOD_COUNTER: Rect = { x0: 9.75, y0: 0.5, x1: 10.5, y1: 3.2 };
export const FOOD_BACK: Rect = { x0: 11.45, y0: 0.1, x1: 12, y1: 3.9 };
export const LOUNGERS = [4.5, 5.9, 7.3].map((x) => ({ x, y0: 6.2, y1: 7.75, w: 0.84 }));
export const ALCOVES: Rect[] = [{ x0: 11.05, y0: 4.98, x1: 12, y1: 6.28 }, { x0: 11.05, y0: 6.36, x1: 12, y1: 7.66 }];
export const MIND_DESK: Rect = { x0: 8.72, y0: 7.45, x1: 10.9, y1: 8 };
export const BOOKSHELF: Rect = { x0: 9.5, y0: 4.9, x1: 10.8, y1: 5.18 };
export const PLANTERS_OUT: Rect[] = [{ x0: 1.9, y0: -0.75, x1: 3.4, y1: -0.3 }, { x0: 8.5, y0: -0.75, x1: 10, y1: -0.3 }];
export const PLANTER_IN: Rect = { x0: 8.12, y0: 6.3, x1: 8.5, y1: 7.9 };
export const HYDRATION: Rect = { x0: 3.5, y0: 7.55, x1: 3.98, y1: 8 };

export const OBSTACLES: Obstacle[] = [
  // Envelope. The side blocks also keep visitors from walking around the store.
  { id: "wall-left", x0: -6, y0: -0.06, x1: 0, y1: 8.2 },
  { id: "wall-right", x0: 12, y0: -0.06, x1: 18, y1: 8.2 },
  { id: "wall-back", x0: 0, y0: 8, x1: 12, y1: 8.2 },
  { id: "facade-left", x0: 0, y0: -0.06, x1: DOORS.entry.x0, y1: 0.06 },
  { id: "facade-mid", x0: DOORS.entry.x1, y0: -0.06, x1: DOORS.exit.x0, y1: 0.06 },
  { id: "facade-right", x0: DOORS.exit.x1, y0: -0.06, x1: 12, y1: 0.06 },
  ...PODS.flatMap((p) => [
    { id: `pod-${p.index}-partition`, x0: 0, y0: p.y0, x1: POD.depth, y1: p.y0 + POD.wall },
    { id: `pod-${p.index}-front`, x0: POD.depth - 0.08, y0: p.y0, x1: POD.depth, y1: p.y0 + POD.doorFrom },
    { id: `pod-${p.index}-${p.kind}`, x0: 0.05, y0: p.y0 + 0.08, x1: 2.05, y1: p.y0 + 0.9 },
  ]),
  { id: "pod-end", x0: 0, y0: 7.9, x1: POD.depth, y1: 8 },
  { id: "desk", ...DESK, r: DESK.r + 0.05 },
  { id: "kiosk", ...KIOSK },
  { id: "food-counter", ...FOOD_COUNTER },
  { id: "food-back", ...FOOD_BACK },
  { id: "reserve", ...AREAS.reserve },
  ...LOUNGERS.map((l, i) => ({ id: `lounger-${i}`, x0: l.x - l.w / 2, y0: l.y0, x1: l.x + l.w / 2, y1: l.y1 })),
  ...[5.2, 6.6].map((x, i) => ({ id: `side-table-${i}`, cx: x, cy: 7.35, r: 0.2 })),
  { id: "hydration", ...HYDRATION },
  { id: "planter-in", ...PLANTER_IN },
  { id: "mind-screen", x0: 8.56, y0: 6.35, x1: 8.64, y1: 8 },
  ...ALCOVES.map((a, i) => ({ id: `alcove-${i}`, ...a })),
  { id: "mind-desk", ...MIND_DESK },
  ...[9.3, 10.3].map((x, i) => ({ id: `stool-${i}`, cx: x, cy: 7.2, r: 0.2 })),
  { id: "bookshelf", ...BOOKSHELF },
  ...PLANTERS_OUT.map((p, i) => ({ id: `planter-out-${i}`, ...p })),
];

export type StopId = "facade" | "entry" | ZoneId | "exit";
export type Stop = { id: StopId; zone: ZoneId | null; pos: Point; look: Point; pitch: number };
/** Guided tour: the order follows the traveller's journey, façade → entry → zones → exit. */
export const STOPS: Stop[] = [
  { id: "facade", zone: null, pos: { x: 4.5, y: -7.2 }, look: { x: 5.9, y: 0 }, pitch: 0.07 },
  { id: "entry", zone: null, pos: { x: 4.6, y: -1.2 }, look: { x: 5.8, y: 4.4 }, pitch: 0 },
  { id: "welcome", zone: "welcome", pos: { x: 4.6, y: 0.75 }, look: { x: 6, y: 3.8 }, pitch: -0.1 },
  { id: "rest", zone: "rest", pos: { x: 3.9, y: 5.3 }, look: { x: 1.3, y: 2.6 }, pitch: 0.02 },
  { id: "food", zone: "food", pos: { x: 7.9, y: 3.7 }, look: { x: 10.7, y: 1.6 }, pitch: -0.03 },
  { id: "wellness", zone: "wellness", pos: { x: 3.7, y: 4.9 }, look: { x: 6.2, y: 7.4 }, pitch: -0.12 },
  { id: "mind", zone: "mind", pos: { x: 8.95, y: 5.6 }, look: { x: 10.9, y: 7 }, pitch: -0.12 },
  { id: "exit", zone: null, pos: { x: 7.4, y: 1.6 }, look: { x: 7.3, y: -6 }, pitch: 0.03 },
];

export function zoneAt(p: Point): AreaId | null {
  for (const id of Object.keys(AREAS) as AreaId[]) {
    const r = AREAS[id];
    if (p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1) return id;
  }
  return null;
}
