"""IRIS SCIENCE — reproducible particle/blob counting and intensity statistics.

Otsu thresholding + connected components. When the image has a calibration (px per unit,
set by the user with the calibration tool), areas and diameters are reported in real units.
All parameters are returned so that a report can be reproduced exactly.
"""

from __future__ import annotations

import math

import cv2
import numpy as np

from ..schemas import Annotation, box_from_px
from .base import Engine, EngineContext, EngineOutput


class ScienceEngine(Engine):
    id = "science"
    name = "Blob counting (Otsu + connected components)"
    task = "measurement"
    kind = "local"
    license = "Apache-2.0 (OpenCV)"
    version = f"opencv {cv2.__version__}"
    description = "Counts distinct objects/particles, measures areas; calibrated units when available."

    def run(self, ctx: EngineContext) -> EngineOutput:
        fr = ctx.language == "fr"
        img = ctx.work
        s = ctx.scale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0)
        polarity = ctx.options.get("polarity", "auto")
        otsu_t, th = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        if polarity == "dark" or (polarity == "auto" and (th > 0).mean() > 0.5):
            th = 255 - th  # objects are the minority phase
            polarity_used = "dark-on-light"
        else:
            polarity_used = "light-on-dark"
        th = cv2.morphologyEx(th, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, labels, stats, cents = cv2.connectedComponentsWithStats(th, 8)
        min_area = max(12, int(float(ctx.options.get("min_area_fraction", 0.00005)) * th.size))
        cal = ctx.options.get("calibration") or {}
        ppu = cal.get("px_per_unit")
        unit = cal.get("unit")
        blobs = []
        for i in range(1, n):
            x, y, w, h, area = stats[i]
            if area < min_area:
                continue
            touches = x == 0 or y == 0 or x + w >= th.shape[1] or y + h >= th.shape[0]
            area_px = area / (s * s)
            eq_d_px = 2 * math.sqrt(area_px / math.pi)
            b = {
                "box": [x / s, y / s, (x + w) / s, (y + h) / s],
                "area_px": round(area_px, 1),
                "equivalent_diameter_px": round(eq_d_px, 2),
                "centroid": [float(cents[i][0] / s / ctx.width), float(cents[i][1] / s / ctx.height)],
                "touches_border": bool(touches),
                "mean_intensity": round(float(gray[labels == i].mean()), 2),
            }
            if ppu:
                b["area_units2"] = round(area_px / (ppu * ppu), 6)
                b["equivalent_diameter_units"] = round(eq_d_px / ppu, 6)
            blobs.append(b)
        blobs.sort(key=lambda b: -b["area_px"])
        areas = np.array([b["area_px"] for b in blobs]) if blobs else np.array([0.0])
        anns = []
        for i, b in enumerate(blobs[:300]):
            size = (
                f"{b['equivalent_diameter_units']:.4g} {unit}" if ppu else f"{b['equivalent_diameter_px']:.1f} px"
            )
            anns.append(
                Annotation(
                    type="box",
                    points=box_from_px(*b["box"], ctx.width, ctx.height),
                    category="particle",
                    title=(f"Objet #{i + 1} — Ø {size}" if fr else f"Object #{i + 1} — Ø {size}"),
                    description=(
                        f"Aire {b['area_px']} px²" + (f" = {b['area_units2']:.4g} {unit}²" if ppu else "") + (" (touche le bord)" if b["touches_border"] else "")
                        if fr
                        else f"Area {b['area_px']} px²" + (f" = {b['area_units2']:.4g} {unit}²" if ppu else "") + (" (touches border)" if b["touches_border"] else "")
                    ),
                    confidence_kind="none",
                    method=self.name,
                    limitations=[
                        "Objets qui se touchent comptés comme un seul ; dépend de l'éclairage."
                        if fr
                        else "Touching objects are counted as one; depends on illumination.",
                    ]
                    + ([] if ppu else ["Non calibré : tailles en pixels." if fr else "Uncalibrated: sizes in pixels."]),
                    layer="auto:science",
                    created_by="engine",
                    visible=i < 150,
                    color="#a78bfa",
                    data={k: v for k, v in b.items() if k != "box"},
                )
            )
        return EngineOutput(
            results={
                "count": len(blobs),
                "count_excluding_border": sum(1 for b in blobs if not b["touches_border"]),
                "area_px_mean": round(float(areas.mean()), 2),
                "area_px_median": round(float(np.median(areas)), 2),
                "area_px_std": round(float(areas.std()), 2),
                "coverage_fraction": round(float((th > 0).mean()), 5),
                "calibration": cal or None,
                "parameters": {
                    "otsu_threshold": float(otsu_t),
                    "polarity": polarity_used,
                    "min_area_px_working": min_area,
                    "working_scale": round(s, 5),
                    "blur": "gaussian 5x5",
                    "morphology": "open 3x3",
                    "connectivity": 8,
                },
                "blobs": blobs[:300],
            },
            annotations=anns,
        )


class MetadataEngine(Engine):
    id = "metadata"
    name = "EXIF metadata"
    task = "metadata"
    kind = "local"
    license = "HPND (Pillow)"
    version = "pillow"
    description = "Camera settings and privacy-sensitive metadata (GPS) report."

    def run(self, ctx: EngineContext) -> EngineOutput:
        fr = ctx.language == "fr"
        ex = dict(ctx.exif)
        notes = []
        if "gps" in ex:
            notes.append(
                "Cette photo contient des coordonnées GPS. Vous pouvez les supprimer depuis l'onglet Métadonnées."
                if fr
                else "This photo contains GPS coordinates. You can remove them from the Metadata tab."
            )
        if not ex or set(ex) <= {"orientation"}:
            notes.append("Aucune métadonnée EXIF exploitable." if fr else "No usable EXIF metadata.")
        t = ex.get("exposure_time_s")
        summary = {
            "camera": " ".join(str(ex[k]) for k in ("make", "model") if k in ex) or None,
            "lens": ex.get("lens"),
            "aperture": f"f/{ex['f_number']:.1f}" if isinstance(ex.get("f_number"), (int, float)) else None,
            "shutter": (f"1/{round(1 / t)} s" if t < 1 else f"{t:g} s") if isinstance(t, (int, float)) and t > 0 else None,
            "iso": ex.get("iso"),
            "focal_length_mm": ex.get("focal_length_mm"),
            "captured_at": ex.get("datetime_original"),
        }
        return EngineOutput(results={"exif": ex, "summary": summary, "notes": notes, "has_gps": "gps" in ex})
