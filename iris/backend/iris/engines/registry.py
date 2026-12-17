"""Engine registry, analysis modes and the orchestrator's engine-selection rules."""

from __future__ import annotations

import cv2
import numpy as np

from .base import Engine
from .change import ChangeEngine
from .detection import DetectionEngine
from .ocr import OcrEngine
from .photography import PhotographyEngine
from .pose import PoseEngine
from .science import MetadataEngine, ScienceEngine
from .segmentation import SegmentationEngine
from .vlm import VlmEngine

ENGINES: dict[str, Engine] = {
    e.id: e
    for e in (
        MetadataEngine(),
        PhotographyEngine(),
        DetectionEngine(),
        SegmentationEngine(),
        PoseEngine(),
        OcrEngine(),
        ChangeEngine(),
        ScienceEngine(),
        VlmEngine(),
    )
}

# Order matters: later engines reuse earlier results (segmentation/pose reuse detection,
# the VLM receives local measurements as grounding).
MODES: dict[str, list[str]] = {
    "general": ["metadata", "photography", "detection", "segmentation", "ocr?", "vlm"],
    "recognition": ["metadata", "photography", "detection", "segmentation", "vlm"],
    "photography": ["metadata", "photography", "vlm"],
    "architecture": ["metadata", "photography", "detection", "vlm"],
    "sport": ["metadata", "detection", "pose", "vlm"],
    "business": ["metadata", "photography", "detection", "ocr", "vlm"],
    "industry": ["metadata", "photography", "detection", "change", "vlm"],
    "text": ["metadata", "ocr", "vlm"],
    "explorer": ["metadata", "photography", "vlm"],
    "science": ["metadata", "photography", "science", "change", "vlm"],
}
ENGINE_ORDER = ["metadata", "photography", "detection", "segmentation", "pose", "ocr", "change", "science", "vlm"]


def text_likelihood(bgr: np.ndarray) -> int:
    """Number of text-line-like regions (classic morphological-gradient heuristic)."""
    h, w = bgr.shape[:2]
    s = 1000 / max(h, w)
    g = cv2.cvtColor(cv2.resize(bgr, None, fx=s, fy=s) if s < 1 else bgr, cv2.COLOR_BGR2GRAY)
    grad = cv2.morphologyEx(g, cv2.MORPH_GRADIENT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    _, bw = cv2.threshold(grad, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
    bw = cv2.morphologyEx(bw, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1)))
    contours, _ = cv2.findContours(bw, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    n = 0
    for c in contours:
        x, y, cw, ch = cv2.boundingRect(c)
        if 8 <= ch <= 60 and cw / max(1, ch) > 2.5 and cw > 30:
            fill = cv2.contourArea(c) / (cw * ch)
            if fill > 0.45:
                n += 1
    return n


def plan_engines(mode: str, options: dict, image_bgr: np.ndarray | None = None) -> tuple[list[str], list[dict]]:
    """Return (engines to run, skipped [{engine, reason}]). Applies the orchestrator rules."""
    requested = options.get("engines") or MODES.get(mode, MODES["general"])
    planned, skipped = [], []
    for raw in requested:
        eid = raw.rstrip("?")
        conditional = raw.endswith("?")
        if eid not in ENGINES:
            continue
        if conditional and eid == "ocr" and image_bgr is not None:
            n = text_likelihood(image_bgr)
            if n < 4:
                skipped.append({"engine": eid, "reason": f"orchestrator: little text detected ({n} candidate lines)"})
                continue
        if eid == "change" and not options.get("reference_image_id"):
            skipped.append({"engine": eid, "reason": "no reference image selected"})
            continue
        if eid == "vlm" and not options.get("cloud_allowed"):
            skipped.append({"engine": eid, "reason": "cloud analysis disabled in privacy settings"})
            continue
        ok, reason = ENGINES[eid].available()
        if not ok:
            skipped.append({"engine": eid, "reason": reason})
            continue
        if eid not in planned:
            planned.append(eid)
    planned.sort(key=ENGINE_ORDER.index)
    return planned, skipped
