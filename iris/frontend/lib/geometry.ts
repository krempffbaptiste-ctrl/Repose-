// Pure geometry helpers for the annotation editor (unit-tested in tests/geometry.test.ts).
import type { Annotation, Calibration, Pt } from "./types";

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function toPx(p: Pt, w: number, h: number): Pt {
  return [p[0] * w, p[1] * h];
}

export function toNorm(p: Pt, w: number, h: number): Pt {
  return [clamp01(p[0] / w), clamp01(p[1] / h)];
}

/** Length of a normalized segment in image pixels (aspect-correct). */
export function lengthPx(a: Pt, b: Pt, w: number, h: number): number {
  return Math.hypot((b[0] - a[0]) * w, (b[1] - a[1]) * h);
}

/** Angle ABC in degrees, computed in pixel space so non-square images are correct. */
export function angleDeg(a: Pt, b: Pt, c: Pt, w: number, h: number): number {
  const v1 = [(a[0] - b[0]) * w, (a[1] - b[1]) * h];
  const v2 = [(c[0] - b[0]) * w, (c[1] - b[1]) * h];
  const d = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]);
  if (d === 0) return NaN;
  const cos = Math.min(1, Math.max(-1, (v1[0] * v2[0] + v1[1] * v2[1]) / d));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function formatLength(px: number, cal: Calibration | null | undefined): string {
  if (cal && cal.px_per_unit > 0) {
    const v = px / cal.px_per_unit;
    return `${v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)} ${cal.unit}`;
  }
  return `${Math.round(px)} px`;
}

/** Calibration from a reference segment of known real length. */
export function calibrationFrom(a: Pt, b: Pt, realLength: number, unit: string, w: number, h: number): Calibration | null {
  const px = lengthPx(a, b, w, h);
  if (!(realLength > 0) || px < 2) return null;
  return { px_per_unit: px / realLength, unit, reference_length: realLength };
}

/** Translate all points, keeping the whole shape inside the image. */
export function translate(points: Pt[], dx: number, dy: number): Pt[] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const ddx = Math.min(Math.max(dx, -Math.min(...xs)), 1 - Math.max(...xs));
  const ddy = Math.min(Math.max(dy, -Math.min(...ys)), 1 - Math.max(...ys));
  return points.map((p) => [p[0] + ddx, p[1] + ddy]);
}

export function normalizeBox(a: Pt, b: Pt): Pt[] {
  return [
    [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
    [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
  ];
}

export function bbox(points: Pt[]): [number, number, number, number] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Minimum number of points a type needs; used to decide when a drawing is complete. */
export const REQUIRED_POINTS: Partial<Record<Annotation["type"], number>> = {
  box: 2,
  point: 1,
  arrow: 2,
  line: 2,
  measure: 2,
  angle: 3,
  callout: 1,
};

export function categoriesOf(anns: Annotation[]): { category: string; count: number }[] {
  const m = new Map<string, number>();
  for (const a of anns) m.set(a.category, (m.get(a.category) ?? 0) + 1);
  return [...m.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
}

const PALETTE: Record<string, string> = {
  composition: "#7dd3fc",
  perspective: "#38bdf8",
  exposure: "#f43f5e",
  sharpness: "#22d3ee",
  text: "#facc15",
  translation: "#34d399",
  pose: "#22d3ee",
  "joint-angle": "#e879f9",
  difference: "#f97316",
  particle: "#a78bfa",
  measure: "#ffffff",
  people: "#60a5fa",
  assistant: "#3b82f6",
  manual: "#2f7bff",
};

export function colorOf(a: Pick<Annotation, "color" | "category">): string {
  return a.color ?? PALETTE[a.category] ?? "#2f7bff";
}
