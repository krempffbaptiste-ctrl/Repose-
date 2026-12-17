"""Server-side rendering of the annotation layer onto the image (PNG export).

The original image is never modified: rendering always produces a new file.
"""

from __future__ import annotations

import io
import math
from collections.abc import Callable
from functools import lru_cache

from PIL import Image as PILImage
from PIL import ImageDraw, ImageFont

from .schemas import Annotation

DEFAULT_COLORS = {
    "composition": "#7dd3fc",
    "perspective": "#38bdf8",
    "exposure": "#f43f5e",
    "sharpness": "#22d3ee",
    "text": "#facc15",
    "pose": "#22d3ee",
    "joint-angle": "#e879f9",
    "difference": "#f97316",
    "particle": "#a78bfa",
    "measure": "#ffffff",
    "people": "#60a5fa",
}
FALLBACK = "#2f7bff"
FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
]


@lru_cache(maxsize=16)
def font(size: int):
    for p in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def hex_rgba(h: str, a: int = 255) -> tuple[int, int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a


def color_of(a: Annotation) -> str:
    return a.color or DEFAULT_COLORS.get(a.category, FALLBACK)


def measure_label(a: Annotation, w: int, h: int, calibration: dict | None) -> str:
    (x1, y1), (x2, y2) = a.points
    px = math.hypot((x2 - x1) * w, (y2 - y1) * h)
    if calibration and calibration.get("px_per_unit"):
        return f"{px / calibration['px_per_unit']:.3g} {calibration.get('unit', '')}".strip()
    return f"{px:.0f} px"


def render(
    base_bytes: bytes,
    annotations: list[Annotation],
    *,
    load_asset: Callable[[str], bytes | None] | None = None,
    calibration: dict | None = None,
    hidden_categories: set[str] | None = None,
) -> bytes:
    base = PILImage.open(io.BytesIO(base_bytes)).convert("RGBA")
    w, h = base.size
    lw = max(2, round(max(w, h) / 450))
    fsize = max(12, round(max(w, h) / 70))
    f = font(fsize)
    hidden = hidden_categories or set()
    visible = [a for a in annotations if a.visible and a.category not in hidden]

    # 1) raster layers first (heatmaps), then vector shapes on top
    for a in visible:
        if a.type != "heatmap" or load_asset is None:
            continue
        data = load_asset(a.data.get("asset_id", ""))
        if not data:
            continue
        hm = PILImage.open(io.BytesIO(data)).convert("RGBA")
        (x1, y1), (x2, y2) = a.points
        bw, bh = max(1, round((x2 - x1) * w)), max(1, round((y2 - y1) * h))
        hm = hm.resize((bw, bh), PILImage.BILINEAR)
        op = float(a.data.get("opacity", 0.6))
        alpha = hm.getchannel("A").point(lambda v, op=op: int(v * op))
        hm.putalpha(alpha)
        layer = PILImage.new("RGBA", base.size, (0, 0, 0, 0))
        layer.paste(hm, (round(x1 * w), round(y1 * h)))
        base = PILImage.alpha_composite(base, layer)

    overlay = PILImage.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)

    def P(pt):
        return (pt[0] * w, pt[1] * h)

    def label(x, y, text, col):
        if not text:
            return
        text = text if len(text) <= 60 else text[:57] + "…"
        tb = d.textbbox((0, 0), text, font=f)
        tw, th = tb[2] - tb[0], tb[3] - tb[1]
        pad = max(2, fsize // 4)
        x = min(max(0, x), w - tw - 2 * pad)
        y = min(max(0, y), h - th - 2 * pad)
        d.rectangle([x, y, x + tw + 2 * pad, y + th + 2 * pad], fill=(5, 8, 20, 210), outline=hex_rgba(col, 255))
        d.text((x + pad, y + pad - tb[1]), text, font=f, fill=(255, 255, 255, 255))

    for a in visible:
        col = color_of(a)
        c = hex_rgba(col)
        pts = [P(p) for p in a.points]
        # raw detector score, deliberately not shown as a percentage: it is not a calibrated probability
        conf = f" {a.confidence:.2f}" if a.confidence is not None and a.confidence_kind == "model_score" else ""
        if a.type == "box":
            d.rectangle([pts[0], pts[1]], outline=c, width=lw)
            label(pts[0][0], pts[0][1] - fsize - 8, a.title + conf, col)
        elif a.type in ("polygon", "highlight"):
            fill = hex_rgba(col, 70 if a.type == "highlight" else 40)
            d.polygon(pts, outline=c, fill=fill, width=lw)
        elif a.type == "point":
            r = lw * 3
            x, y = pts[0]
            d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, 255), fill=c, width=max(1, lw // 2))
            label(x + r + 4, y - fsize, a.title, col)
        elif a.type in ("line", "arrow", "measure"):
            d.line(pts, fill=c, width=lw)
            if a.type == "arrow":
                (x1, y1), (x2, y2) = pts
                ang = math.atan2(y2 - y1, x2 - x1)
                hl = lw * 6
                for s in (-0.45, 0.45):
                    d.line([(x2, y2), (x2 - hl * math.cos(ang + s), y2 - hl * math.sin(ang + s))], fill=c, width=lw)
                if a.title:
                    label(x2 + 6, y2 + 6, a.title, col)
            if a.type == "measure":
                (x1, y1), (x2, y2) = pts
                ang = math.atan2(y2 - y1, x2 - x1) + math.pi / 2
                t = lw * 4
                for x, y in pts:
                    d.line([(x - t * math.cos(ang), y - t * math.sin(ang)), (x + t * math.cos(ang), y + t * math.sin(ang))], fill=c, width=lw)
                label((x1 + x2) / 2, (y1 + y2) / 2 + 6, measure_label(a, w, h, calibration), col)
        elif a.type == "angle":
            d.line([pts[0], pts[1], pts[2]], fill=c, width=lw)
            x, y = pts[1]
            r = lw * 2
            d.ellipse([x - r, y - r, x + r, y + r], fill=c)
            label(x + 8, y + 4, a.title, col)
        elif a.type == "grid":
            (x1, y1), (x2, y2) = pts
            rows, cols = int(a.data.get("rows", 3)), int(a.data.get("cols", 3))
            gc = hex_rgba(col, 150)
            for i in range(1, cols):
                x = x1 + (x2 - x1) * i / cols
                d.line([(x, y1), (x, y2)], fill=gc, width=max(1, lw // 2))
            for i in range(1, rows):
                y = y1 + (y2 - y1) * i / rows
                d.line([(x1, y), (x2, y)], fill=gc, width=max(1, lw // 2))
        elif a.type == "callout":
            x, y = pts[0]
            label(x, y, a.title, col)
        elif a.type == "keypoints":
            edges = a.data.get("edges", [])
            vis = a.data.get("visibility", [1] * len(pts))
            for i, j in edges:
                if i < len(pts) and j < len(pts) and vis[i] > 0.5 and vis[j] > 0.5:
                    d.line([pts[i], pts[j]], fill=c, width=lw)
            r = lw * 1.6
            for k, (x, y) in enumerate(pts):
                if vis[k] > 0.5:
                    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 255), outline=c)
    out = PILImage.alpha_composite(base, overlay).convert("RGB")
    buf = io.BytesIO()
    out.save(buf, format="PNG", optimize=False, compress_level=4)
    return buf.getvalue()
