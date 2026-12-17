"""Synthetic, fully generated test material (no personal data, reproducible by seed)."""

from __future__ import annotations

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans.ttf",
]


def scene(w: int = 960, h: int = 640, seed: int = 0) -> np.ndarray:
    """Textured synthetic scene (gradient sky, ground, shapes) in BGR."""
    rng = np.random.default_rng(seed)
    img = np.zeros((h, w, 3), np.uint8)
    for y in range(h):
        t = y / h
        img[y] = (int(200 - 80 * t), int(170 - 60 * t), int(120 - 40 * t)) if y < h * 0.55 else (60, int(110 + 30 * t), 70)
    for _ in range(25):
        x, y = rng.integers(0, w), rng.integers(0, h)
        r = int(rng.integers(8, 40))
        col = tuple(int(c) for c in rng.integers(0, 255, 3))
        cv2.circle(img, (int(x), int(y)), r, col, -1)
    for i in range(0, w, 24):
        cv2.line(img, (i, int(h * 0.55)), (w // 2, h), (40, 40, 40), 1)
    cv2.rectangle(img, (int(w * 0.6), int(h * 0.2)), (int(w * 0.8), int(h * 0.5)), (30, 30, 200), -1)
    cv2.putText(img, "IRIS", (40, 80), cv2.FONT_HERSHEY_SIMPLEX, 2.0, (255, 255, 255), 4)
    return img


def horizon(angle_deg: float, w: int = 900, h: int = 600) -> np.ndarray:
    img = np.full((h, w, 3), 200, np.uint8)
    img[h // 2 :] = 60
    m = cv2.getRotationMatrix2D((w / 2, h / 2), angle_deg, 1.0)
    return cv2.warpAffine(img, m, (w, h), borderMode=cv2.BORDER_REFLECT)


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def text_page(lines: list[str], size: int = 30, margin: int = 40) -> np.ndarray:
    f = font(size)
    w = max(int(f.getlength(t)) for t in lines) + 2 * margin
    h = len(lines) * int(size * 1.6) + 2 * margin
    pil = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(pil)
    for i, t in enumerate(lines):
        d.text((margin, margin + i * int(size * 1.6)), t, fill="black", font=f)
    return cv2.cvtColor(np.asarray(pil), cv2.COLOR_RGB2BGR)


def blobs(n: int, seed: int, w: int = 900, h: int = 700, r_range=(8, 18)) -> tuple[np.ndarray, int]:
    """n non-overlapping dark disks on a light, slightly noisy background. Returns (image, n_placed)."""
    rng = np.random.default_rng(seed)
    img = np.full((h, w, 3), 225, np.uint8)
    placed: list[tuple[int, int, int]] = []
    tries = 0
    while len(placed) < n and tries < 20000:
        tries += 1
        r = int(rng.integers(*r_range))
        x, y = int(rng.integers(r + 2, w - r - 2)), int(rng.integers(r + 2, h - r - 2))
        if all((x - a) ** 2 + (y - b) ** 2 > (r + c + 6) ** 2 for a, b, c in placed):
            placed.append((x, y, r))
            cv2.circle(img, (x, y), r, (40, 40, 40), -1, lineType=cv2.LINE_AA)
    noise = rng.normal(0, 4, img.shape)
    return np.clip(img + noise, 0, 255).astype(np.uint8), len(placed)


# ---------------------------------------------------------------- degradations


def blur(img: np.ndarray, sigma: float) -> np.ndarray:
    return img if sigma <= 0 else cv2.GaussianBlur(img, (0, 0), sigma)


def add_noise(img: np.ndarray, sigma: float, seed: int = 0) -> np.ndarray:
    if sigma <= 0:
        return img
    rng = np.random.default_rng(seed)
    return np.clip(img.astype(np.float64) + rng.normal(0, sigma, img.shape), 0, 255).astype(np.uint8)


def jpeg(img: np.ndarray, quality: int) -> np.ndarray:
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, quality])
    assert ok
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def gain(img: np.ndarray, g: float) -> np.ndarray:
    return np.clip(img.astype(np.float64) * g, 0, 255).astype(np.uint8)


def rotate(img: np.ndarray, deg: float) -> np.ndarray:
    h, w = img.shape[:2]
    m = cv2.getRotationMatrix2D((w / 2, h / 2), deg, 1.0)
    return cv2.warpAffine(img, m, (w, h), borderMode=cv2.BORDER_REPLICATE)


def rescale(img: np.ndarray, f: float) -> np.ndarray:
    return cv2.resize(img, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)


def low_contrast(img: np.ndarray, k: float = 0.35) -> np.ndarray:
    return np.clip((img.astype(np.float64) - 128) * k + 128, 0, 255).astype(np.uint8)
