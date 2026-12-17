"""The IRIS annotation model — the contract shared by engines, API, renderer and frontend.

Coordinates are normalized to the *display* image (EXIF orientation applied):
x = px / width, y = py / height, both in [0, 1]. Normalized coordinates survive zoom,
rotation and resizing of the view because the view transforms the image and the
annotation layer together.
"""

from __future__ import annotations

import uuid
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator, model_validator

AnnotationType = Literal[
    "box",  # 2 points: top-left, bottom-right
    "polygon",  # >= 3 points (segmentation)
    "point",  # 1 point (point of interest)
    "arrow",  # 2 points: tail, head
    "line",  # 2 points
    "angle",  # 3 points: arm A, vertex, arm B
    "measure",  # 2 points; length shown with the image calibration
    "grid",  # 2 points (extent) + data.rows / data.cols
    "heatmap",  # 2 points (extent) + data.asset_id
    "highlight",  # >= 3 points, filled zone
    "callout",  # 1 point anchor (bubble with text)
    "keypoints",  # n points + data.edges (skeleton)
]

POINT_COUNTS: dict[str, tuple[int, int | None]] = {
    "box": (2, 2),
    "polygon": (3, None),
    "point": (1, 1),
    "arrow": (2, 2),
    "line": (2, 2),
    "angle": (3, 3),
    "measure": (2, 2),
    "grid": (2, 2),
    "heatmap": (2, 2),
    "highlight": (3, None),
    "callout": (1, 1),
    "keypoints": (1, None),
}

ConfidenceKind = Literal["model_score", "ocr_score", "heuristic", "verbal", "none"]
CreatedBy = Literal["engine", "user", "assistant"]


class Annotation(BaseModel):
    id: str = Field(default_factory=lambda: uuid.uuid4().hex)
    type: AnnotationType
    points: list[tuple[float, float]]
    category: str = Field(min_length=1, max_length=40)
    title: str = Field(default="", max_length=200)
    description: str = Field(default="", max_length=4000)
    # A numeric confidence is only provided when it is interpretable. `confidence_kind`
    # tells how to read it (e.g. a detector score is NOT a calibrated probability).
    confidence: float | None = Field(default=None, ge=0, le=1)
    confidence_kind: ConfidenceKind = "none"
    method: str = Field(default="manual", max_length=200)
    sources: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    layer: str = Field(default="manual", max_length=60)
    created_by: CreatedBy = "user"
    visible: bool = True
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    data: dict[str, Any] = Field(default_factory=dict)

    @field_validator("points")
    @classmethod
    def _clamp(cls, pts: list[tuple[float, float]]) -> list[tuple[float, float]]:
        out = []
        for x, y in pts:
            if x != x or y != y:  # NaN
                raise ValueError("NaN coordinate")
            out.append((min(1.0, max(0.0, float(x))), min(1.0, max(0.0, float(y)))))
        return out

    @model_validator(mode="after")
    def _check_points(self) -> Annotation:
        lo, hi = POINT_COUNTS[self.type]
        n = len(self.points)
        if n < lo or (hi is not None and n > hi):
            raise ValueError(f"{self.type} needs {lo}{'+' if hi is None else ''} points, got {n}")
        if len(self.points) > 2000:
            raise ValueError("too many points")
        if self.type in ("box", "grid", "heatmap"):
            (x1, y1), (x2, y2) = self.points
            self.points = [(min(x1, x2), min(y1, y2)), (max(x1, x2), max(y1, y2))]
        return self


class AnnotationPatch(BaseModel):
    points: list[tuple[float, float]] | None = None
    category: str | None = Field(default=None, min_length=1, max_length=40)
    title: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    visible: bool | None = None
    color: str | None = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")
    data: dict[str, Any] | None = None


def box_from_px(x1: float, y1: float, x2: float, y2: float, w: int, h: int) -> list[tuple[float, float]]:
    return [(x1 / w, y1 / h), (x2 / w, y2 / h)]


def pts_from_px(points, w: int, h: int) -> list[tuple[float, float]]:
    return [(float(x) / w, float(y) / h) for x, y in points]
