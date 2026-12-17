import { describe, expect, it } from "vitest";
import { angleDeg, bbox, calibrationFrom, categoriesOf, clamp01, colorOf, formatLength, lengthPx, normalizeBox, toNorm, toPx, translate } from "../lib/geometry";
import { dictionaries, translate as tr } from "../lib/i18n";
import type { Annotation } from "../lib/types";

describe("geometry", () => {
  it("round-trips normalized <-> pixel coordinates", () => {
    expect(toPx([0.5, 0.25], 800, 400)).toEqual([400, 100]);
    expect(toNorm([400, 100], 800, 400)).toEqual([0.5, 0.25]);
    expect(toNorm([-10, 900], 800, 400)).toEqual([0, 1]);
    expect(clamp01(1.5)).toBe(1);
  });

  it("measures lengths in pixel space (aspect-correct)", () => {
    // horizontal 0.5 of 1000px = 500px, vertical 0.5 of 200px = 100px
    expect(lengthPx([0, 0], [0.5, 0], 1000, 200)).toBeCloseTo(500);
    expect(lengthPx([0, 0], [0, 0.5], 1000, 200)).toBeCloseTo(100);
  });

  it("computes angles in pixel space for non-square images", () => {
    // right angle in pixels on a 2:1 image
    expect(angleDeg([0.5, 0], [0.5, 0.5], [1, 0.5], 200, 100)).toBeCloseTo(90);
    // 45° in pixels: (dx=50px, dy=50px) on a 200x100 image => normalized (0.25, 0.5)
    expect(angleDeg([1, 0.5], [0.5, 0.5], [0.75, 0], 200, 100)).toBeCloseTo(45);
    expect(angleDeg([0.5, 0.5], [0.5, 0.5], [1, 1], 10, 10)).toBeNaN();
  });

  it("calibrates and formats lengths", () => {
    const cal = calibrationFrom([0, 0], [0.5, 0], 10, "cm", 400, 300)!;
    expect(cal.px_per_unit).toBeCloseTo(20);
    expect(formatLength(100, cal)).toBe("5.00 cm");
    expect(formatLength(123.4, null)).toBe("123 px");
    expect(calibrationFrom([0, 0], [0, 0], 10, "cm", 400, 300)).toBeNull();
    expect(calibrationFrom([0, 0], [1, 0], 0, "cm", 400, 300)).toBeNull();
  });

  it("translates shapes while keeping them inside the image", () => {
    const moved = translate(
      [
        [0.8, 0.1],
        [0.9, 0.2],
      ],
      0.5,
      -0.5,
    );
    expect(moved[1][0]).toBeCloseTo(1);
    expect(moved[0][1]).toBeCloseTo(0);
    expect(moved[1][0] - moved[0][0]).toBeCloseTo(0.1); // size preserved
  });

  it("normalizes boxes and computes bounding boxes", () => {
    expect(normalizeBox([0.8, 0.9], [0.2, 0.1])).toEqual([
      [0.2, 0.1],
      [0.8, 0.9],
    ]);
    expect(
      bbox([
        [0.3, 0.6],
        [0.1, 0.9],
        [0.5, 0.2],
      ]),
    ).toEqual([0.1, 0.2, 0.5, 0.9]);
  });

  it("groups categories and picks colors", () => {
    const a = (category: string, color: string | null = null) => ({ category, color }) as Annotation;
    expect(categoriesOf([a("text"), a("text"), a("people")])).toEqual([
      { category: "text", count: 2 },
      { category: "people", count: 1 },
    ]);
    expect(colorOf(a("text"))).toBe("#facc15");
    expect(colorOf(a("text", "#123456"))).toBe("#123456");
    expect(colorOf(a("unknown"))).toBe("#2f7bff");
  });
});

describe("i18n", () => {
  it("has the same keys in FR and EN, all non-empty", () => {
    const fr = Object.keys(dictionaries.fr).sort();
    const en = Object.keys(dictionaries.en).sort();
    expect(en).toEqual(fr);
    for (const k of fr) {
      expect(dictionaries.fr[k as keyof typeof dictionaries.fr].trim()).not.toBe("");
      expect(dictionaries.en[k as keyof typeof dictionaries.en].trim()).not.toBe("");
    }
  });

  it("interpolates variables and falls back to the key", () => {
    expect(tr("en", "studio.annotations_added", { n: 3 })).toBe("3 annotation(s) added");
    expect(tr("fr", "missing.key")).toBe("missing.key");
  });
});
