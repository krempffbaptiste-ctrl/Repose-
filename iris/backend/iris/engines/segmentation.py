"""Instance segmentation (MVP): GrabCut (OpenCV) initialised with each detector box.

This is a classical, model-free refinement: it separates foreground from background
inside the box using colour statistics. It is NOT a learned segmentation model (SAM-class
models are evaluated in docs/MODELS.md and planned behind this same interface).
"""

from __future__ import annotations

import cv2
import numpy as np

from ..schemas import Annotation, pts_from_px
from .base import Engine, EngineContext, EngineOutput
from .detection import COCO_EN, COCO_FR, SUPERCATEGORY, detect


def grabcut_polygon(bgr: np.ndarray, box: list[float], iters: int = 4) -> tuple[np.ndarray | None, float]:
    h, w = bgr.shape[:2]
    x1, y1, x2, y2 = (int(round(v)) for v in box)
    bw, bh = x2 - x1, y2 - y1
    if bw < 8 or bh < 8:
        return None, 0.0
    pad = int(0.1 * max(bw, bh))
    cx1, cy1, cx2, cy2 = max(0, x1 - pad), max(0, y1 - pad), min(w, x2 + pad), min(h, y2 + pad)
    crop = bgr[cy1:cy2, cx1:cx2]
    s = min(1.0, 400 / max(crop.shape[:2]))
    small = cv2.resize(crop, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else crop
    rect = (
        max(1, int((x1 - cx1) * s)),
        max(1, int((y1 - cy1) * s)),
        max(2, int(bw * s) - 2),
        max(2, int(bh * s) - 2),
    )
    mask = np.zeros(small.shape[:2], np.uint8)
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    try:
        cv2.grabCut(small, mask, rect, bgd, fgd, iters, cv2.GC_INIT_WITH_RECT)
    except cv2.error:
        return None, 0.0
    fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    contours, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None, 0.0
    c = max(contours, key=cv2.contourArea)
    fill = cv2.contourArea(c) / max(1.0, rect[2] * rect[3])
    approx = cv2.approxPolyDP(c, 0.006 * cv2.arcLength(c, True), True).reshape(-1, 2).astype(np.float64)
    if len(approx) < 3:
        return None, 0.0
    approx = approx / s + [cx1, cy1]
    return approx, float(fill)


class SegmentationEngine(Engine):
    id = "segmentation"
    name = "GrabCut refinement (OpenCV)"
    task = "segmentation"
    kind = "local"
    license = "Apache-2.0 (OpenCV)"
    version = f"opencv {cv2.__version__}"
    description = "Foreground polygon inside each detected box (classical, colour-model based)."

    def run(self, ctx: EngineContext) -> EngineOutput:
        fr = ctx.language == "fr"
        prev = ctx.previous.get("detection")
        dets = prev["detections"] if prev else detect(ctx.image)
        names = COCO_FR if fr else COCO_EN
        anns, out = [], []
        for d in dets[: int(ctx.options.get("max_segments", 8))]:
            poly, fill = grabcut_polygon(ctx.image, d["box"])
            if poly is None or fill < 0.08:
                continue
            a = Annotation(
                type="polygon",
                points=pts_from_px(poly, ctx.width, ctx.height),
                category=SUPERCATEGORY[d["cls"]],
                title=(f"Contour : {names[d['cls']]}" if fr else f"Outline: {names[d['cls']]}"),
                description=(
                    f"Silhouette estimée dans la boîte détectée (remplissage {fill:.0%})."
                    if fr
                    else f"Estimated silhouette inside the detected box ({fill:.0%} fill)."
                ),
                confidence_kind="none",
                method=self.name,
                sources=["Rother et al., GrabCut, SIGGRAPH 2004"],
                limitations=[
                    "Méthode non apprise : échoue si l'objet et le fond ont des couleurs proches."
                    if fr
                    else "Non-learned method: fails when object and background colours are similar.",
                ],
                layer="auto:segmentation",
                created_by="engine",
                data={"source_detection": d.get("annotation_id"), "box_fill": round(fill, 3)},
            )
            anns.append(a)
            out.append({"class": COCO_EN[d["cls"]], "box_fill": round(fill, 3), "vertices": len(poly), "annotation_id": a.id})
        return EngineOutput(results={"segments": out}, annotations=anns)
