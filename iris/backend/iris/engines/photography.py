"""IRIS PHOTOGRAPHY — algorithmic photographic analysis (OpenCV/NumPy, fully local).

Every metric is computed from pixels; every verdict is a documented heuristic with its
thresholds exposed in the results so it can be audited and recalibrated (see eval/).
"""

from __future__ import annotations

import math

import cv2
import numpy as np

from ..imaging import encode_png_rgba, heatmap_rgba
from ..schemas import Annotation, pts_from_px
from .base import Engine, EngineContext, EngineOutput

THRESHOLDS = {
    "highlight_level": 250,
    "shadow_level": 5,
    "clip_warn_fraction": 0.02,
    "under_median": 70,
    "over_median": 185,
    "sharp_p90_tenengrad_soft": 0.012,
    "sharp_p90_tenengrad_blurry": 0.005,
    "noise_sigma_moderate": 2.5,
    "noise_sigma_high": 5.0,
    "wb_cast_ab": 4.0,
}


def L(lang: str, fr: str, en: str) -> str:
    return fr if lang == "fr" else en


# ----------------------------------------------------------------------------- metrics


def _srgb_to_linear(v: float) -> float:
    c = v / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def exposure_metrics(y: np.ndarray) -> dict:
    flat = y.ravel()
    p = np.percentile(flat, [1, 5, 50, 95, 99])
    hi = float(np.mean(flat >= THRESHOLDS["highlight_level"]))
    lo = float(np.mean(flat <= THRESHOLDS["shadow_level"]))
    mean = float(flat.mean())
    # Heuristic EV offset of the median relative to mid-grey (sRGB 118 ≈ 18 % reflectance),
    # computed on linearised values. Negative = darker than mid-grey (needs more exposure).
    ev = math.log2(max(1e-4, _srgb_to_linear(float(p[2]))) / _srgb_to_linear(118.0))
    median = float(p[2])
    if hi > THRESHOLDS["clip_warn_fraction"] and median > 150:
        verdict = "overexposed"
    elif lo > THRESHOLDS["clip_warn_fraction"] * 2 and median < 60:
        verdict = "underexposed"
    elif median < THRESHOLDS["under_median"]:
        verdict = "dark"
    elif median > THRESHOLDS["over_median"]:
        verdict = "bright"
    else:
        verdict = "balanced"
    return {
        "mean": round(mean, 2),
        "median": round(median, 2),
        "p1": round(float(p[0]), 1),
        "p5": round(float(p[1]), 1),
        "p95": round(float(p[3]), 1),
        "p99": round(float(p[4]), 1),
        "clipped_highlights_pct": round(hi * 100, 3),
        "crushed_shadows_pct": round(lo * 100, 3),
        "ev_offset_estimate": round(ev, 2),
        "verdict": verdict,
    }


def contrast_metrics(y: np.ndarray) -> dict:
    p1, p99 = np.percentile(y, [1, 99])
    rms = float(y.std() / 255.0)
    verdict = "low" if rms < 0.12 else "high" if rms > 0.30 else "normal"
    return {"rms": round(rms, 4), "dynamic_range": round(float(p99 - p1), 1), "verdict": verdict}


def colorfulness(bgr: np.ndarray) -> float:
    """Hasler & Süsstrunk (2003) colourfulness metric."""
    b, g, r = (bgr[..., i].astype(np.float32) for i in range(3))
    rg = r - g
    yb = 0.5 * (r + g) - b
    return float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))


def saturation_metrics(bgr: np.ndarray) -> dict:
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    s = hsv[..., 1].astype(np.float32) / 255.0
    cf = colorfulness(bgr)
    verdict = "muted" if cf < 25 else "vivid" if cf > 85 else "moderate"
    return {
        "mean_saturation": round(float(s.mean()), 4),
        "p95_saturation": round(float(np.percentile(s, 95)), 4),
        "colorfulness": round(cf, 2),
        "verdict": verdict,
    }


def white_balance_metrics(bgr: np.ndarray) -> dict:
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    lum = lab[..., 0] * 100 / 255
    a = lab[..., 1] - 128
    b = lab[..., 2] - 128
    chroma = np.sqrt(a**2 + b**2)
    mask = (chroma < 18) & (lum > 20) & (lum < 95)
    frac = float(mask.mean())
    method = "near-neutral pixels (Lab chroma < 18)"
    if frac < 0.02:
        mask = np.ones_like(mask, dtype=bool)
        method = "grey-world (too few neutral pixels)"
    ma, mb = float(a[mask].mean()), float(b[mask].mean())
    t = THRESHOLDS["wb_cast_ab"]
    cast = []
    if mb > t:
        cast.append("warm")
    elif mb < -t:
        cast.append("cool")
    if ma > t:
        cast.append("magenta")
    elif ma < -t:
        cast.append("green")
    means = bgr.reshape(-1, 3).astype(np.float64).mean(axis=0)
    g = means[1]
    gains = {"r": round(g / max(1, means[2]), 3), "g": 1.0, "b": round(g / max(1, means[0]), 3)}
    return {
        "neutral_a": round(ma, 2),
        "neutral_b": round(mb, 2),
        "neutral_pixel_fraction": round(frac, 4),
        "cast": cast or ["neutral"],
        "grey_world_gains": gains,
        "method": method,
    }


def _tile_sharpness(gray: np.ndarray, tiles: int = 16) -> np.ndarray:
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    ten = (gx**2 + gy**2) / (255.0**2 * 16)  # normalized Tenengrad
    h, w = gray.shape
    th, tw = h // tiles, w // tiles
    grid = np.zeros((tiles, tiles), np.float32)
    for i in range(tiles):
        for j in range(tiles):
            grid[i, j] = ten[i * th : (i + 1) * th, j * tw : (j + 1) * tw].mean()
    return grid


def sharpness_metrics(bgr: np.ndarray) -> tuple[dict, np.ndarray]:
    h, w = bgr.shape[:2]
    s = 1024 / max(h, w)
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    if s < 1:
        g = cv2.resize(g, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    # Contrast normalisation (p1..p99 -> 0..255) so a dark or flat exposure is not read as blur.
    lo, hi = np.percentile(g, [1, 99])
    g = np.clip((g.astype(np.float32) - lo) * (255.0 / max(8.0, float(hi - lo))), 0, 255).astype(np.uint8)
    lap = float(cv2.Laplacian(g, cv2.CV_64F).var())
    grid = _tile_sharpness(g)
    p90 = float(np.percentile(grid, 90))
    peak = float(grid.max())
    rel = grid / max(1e-9, peak)
    sharp_fraction = float(np.mean(rel > 0.35))
    if p90 < THRESHOLDS["sharp_p90_tenengrad_blurry"]:
        verdict = "blurry"
    elif p90 < THRESHOLDS["sharp_p90_tenengrad_soft"]:
        verdict = "soft"
    else:
        verdict = "sharp"
    if sharp_fraction < 0.25 and verdict != "blurry":
        dof = "shallow"
    elif sharp_fraction > 0.6:
        dof = "deep"
    else:
        dof = "medium"
    yy, xx = np.unravel_index(np.argmax(grid), grid.shape)
    return (
        {
            "laplacian_variance": round(lap, 2),
            "tenengrad_p90": round(p90, 5),
            "tenengrad_peak": round(peak, 5),
            "sharp_area_fraction": round(sharp_fraction, 3),
            "apparent_depth_of_field": dof,
            "sharpest_tile": {"x": (xx + 0.5) / grid.shape[1], "y": (yy + 0.5) / grid.shape[0]},
            "verdict": verdict,
            "normalized_long_side": int(max(g.shape)),
        },
        grid,
    )


def noise_sigma(bgr: np.ndarray) -> dict:
    """Immerkær (1996) fast noise variance estimation on flat regions, at full resolution."""
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float64)
    h, w = g.shape
    c = 1024
    if h > c and w > c:
        y0, x0 = (h - c) // 2, (w - c) // 2
        g = g[y0 : y0 + c, x0 : x0 + c]
    k = np.array([[1, -2, 1], [-2, 4, -2], [1, -2, 1]], np.float64)
    conv = np.abs(cv2.filter2D(g, cv2.CV_64F, k))[1:-1, 1:-1]
    # Homogeneity is judged on a smoothed copy: selecting "flat" pixels on the noisy image
    # itself would favour pixels where the noise happened to be small (downward bias).
    gs = cv2.GaussianBlur(g, (0, 0), 2.0)
    gx = cv2.Sobel(gs, cv2.CV_64F, 1, 0)[1:-1, 1:-1]
    gy = cv2.Sobel(gs, cv2.CV_64F, 0, 1)[1:-1, 1:-1]
    mag = np.hypot(gx, gy)
    flat = mag < np.percentile(mag, 50)
    unclipped = (g[1:-1, 1:-1] > 8) & (g[1:-1, 1:-1] < 247)
    sel = flat & unclipped
    if sel.sum() < 1000:
        sel = unclipped if unclipped.sum() > 1000 else np.ones_like(flat)
    sigma = math.sqrt(math.pi / 2) * float(conv[sel].mean()) / 6.0
    verdict = (
        "high"
        if sigma > THRESHOLDS["noise_sigma_high"]
        else "moderate"
        if sigma > THRESHOLDS["noise_sigma_moderate"]
        else "low"
    )
    return {"sigma_8bit": round(sigma, 3), "verdict": verdict, "method": "Immerkær 1996, flat regions"}


COLOR_NAMES = [
    (0, "rouge", "red"),
    (20, "orange", "orange"),
    (45, "jaune", "yellow"),
    (75, "vert-jaune", "yellow-green"),
    (140, "vert", "green"),
    (175, "cyan", "cyan"),
    (215, "bleu", "blue"),
    (265, "violet", "violet"),
    (300, "magenta", "magenta"),
    (340, "rose", "pink"),
    (360, "rouge", "red"),
]


def color_name(rgb: tuple[int, int, int], lang: str) -> str:
    r, g, b = (c / 255 for c in rgb)
    mx, mn = max(r, g, b), min(r, g, b)
    light = (mx + mn) / 2
    sat = 0 if mx == mn else (mx - mn) / (1 - abs(2 * light - 1) + 1e-9)
    if sat < 0.15 or mx - mn < 0.08:
        if light < 0.15:
            return L(lang, "noir", "black")
        if light > 0.88:
            return L(lang, "blanc", "white")
        return L(lang, "gris", "grey")
    if mx == r:
        hue = (60 * ((g - b) / (mx - mn))) % 360
    elif mx == g:
        hue = 60 * ((b - r) / (mx - mn)) + 120
    else:
        hue = 60 * ((r - g) / (mx - mn)) + 240
    name = ("rouge", "red")
    for i in range(len(COLOR_NAMES) - 1):
        if COLOR_NAMES[i][0] <= hue < COLOR_NAMES[i + 1][0]:
            mid = (COLOR_NAMES[i][0] + COLOR_NAMES[i + 1][0]) / 2
            ref = COLOR_NAMES[i] if hue < mid else COLOR_NAMES[i + 1]
            name = (ref[1], ref[2])
            break
    base = name[0] if lang == "fr" else name[1]
    if light < 0.3:
        return L(lang, f"{base} foncé", f"dark {base}")
    if light > 0.75:
        return L(lang, f"{base} clair", f"light {base}")
    return base


def dominant_colors(bgr: np.ndarray, k: int = 5, lang: str = "fr") -> list[dict]:
    small = cv2.resize(bgr, (120, 120), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB).reshape(-1, 3).astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5)
    cv2.setRNGSeed(7)  # deterministic results
    _, labels, centers = cv2.kmeans(lab, k, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(labels.ravel(), minlength=k)
    out = []
    for idx in np.argsort(-counts):
        c = centers[idx].reshape(1, 1, 3).astype(np.uint8)
        b, g, r = cv2.cvtColor(c, cv2.COLOR_LAB2BGR)[0, 0]
        rgb = (int(r), int(g), int(b))
        out.append(
            {
                "hex": "#{:02x}{:02x}{:02x}".format(*rgb),
                "rgb": list(rgb),
                "share": round(float(counts[idx] / counts.sum()), 4),
                "name": color_name(rgb, lang),
            }
        )
    return out


def spectral_residual_saliency(bgr: np.ndarray) -> np.ndarray:
    """Hou & Zhang (2007) spectral residual saliency, returned at 128 px width, in [0,1]."""
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32)
    h, w = g.shape
    sw, sh = 128, max(8, round(128 * h / w))
    small = cv2.resize(g, (sw, sh), interpolation=cv2.INTER_AREA)
    f = np.fft.fft2(small)
    amp = np.log(np.abs(f) + 1e-8)
    phase = np.angle(f)
    residual = amp - cv2.blur(amp, (3, 3))
    sal = np.abs(np.fft.ifft2(np.exp(residual + 1j * phase))) ** 2
    sal = cv2.GaussianBlur(sal.astype(np.float32), (0, 0), sigmaX=3)
    sal -= sal.min()
    sal /= max(1e-9, sal.max())
    return sal


def composition_metrics(bgr: np.ndarray) -> tuple[dict, np.ndarray]:
    sal = spectral_residual_saliency(bgr)
    h, w = sal.shape
    thr = np.percentile(sal, 90)
    ys, xs = np.nonzero(sal >= thr)
    wts = sal[ys, xs]
    cx = float((xs * wts).sum() / wts.sum() + 0.5) / w
    cy = float((ys * wts).sum() / wts.sum() + 0.5) / h
    thirds = [(1 / 3, 1 / 3), (2 / 3, 1 / 3), (1 / 3, 2 / 3), (2 / 3, 2 / 3)]
    dists = [math.hypot(cx - tx, cy - ty) for tx, ty in thirds]
    nearest = int(np.argmin(dists))
    d_center = math.hypot(cx - 0.5, cy - 0.5)
    thirds_score = max(0.0, 1 - dists[nearest] / 0.2)
    left = float(sal[:, : w // 2].sum())
    right = float(sal[:, w // 2 :].sum())
    top = float(sal[: h // 2].sum())
    bottom = float(sal[h // 2 :].sum())
    tot = left + right
    placement = "thirds" if dists[nearest] < 0.08 else "centered" if d_center < 0.08 else "free"
    return (
        {
            "subject_centroid": {"x": round(cx, 4), "y": round(cy, 4)},
            "nearest_power_point": {"x": thirds[nearest][0], "y": thirds[nearest][1]},
            "distance_to_power_point": round(dists[nearest], 4),
            "distance_to_center": round(d_center, 4),
            "rule_of_thirds_score": round(thirds_score, 3),
            "placement": placement,
            "balance_left_right": round((left - right) / max(1e-9, tot), 3),
            "balance_top_bottom": round((top - bottom) / max(1e-9, top + bottom), 3),
            "method": "spectral residual saliency (Hou & Zhang 2007), top-10% centroid",
        },
        sal,
    )


def symmetry_metrics(bgr: np.ndarray) -> dict:
    g = cv2.cvtColor(cv2.resize(bgr, (256, 256), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    e = cv2.GaussianBlur(cv2.Canny(g, 60, 160).astype(np.float32), (0, 0), 3)

    def corr(a, b):
        a, b = a.ravel() - a.mean(), b.ravel() - b.mean()
        d = np.linalg.norm(a) * np.linalg.norm(b)
        return float(a @ b / d) if d > 0 else 0.0

    lr = max(0.0, corr(e, e[:, ::-1]))
    tb = max(0.0, corr(e, e[::-1, :]))
    return {
        "left_right": round(lr, 3),
        "top_bottom": round(tb, 3),
        "verdict": "symmetric" if lr > 0.6 or tb > 0.6 else "partial" if lr > 0.35 or tb > 0.35 else "asymmetric",
    }


def line_metrics(bgr: np.ndarray) -> dict:
    h, w = bgr.shape[:2]
    g = cv2.GaussianBlur(cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    edges = cv2.Canny(g, 50, 150)
    min_len = 0.08 * min(h, w)
    raw = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=60, minLineLength=min_len, maxLineGap=8)
    lines = []
    if raw is not None:
        for x1, y1, x2, y2 in np.asarray(raw).reshape(-1, 4):
            length = math.hypot(x2 - x1, y2 - y1)
            ang = math.degrees(math.atan2(y2 - y1, x2 - x1))
            ang = ((ang + 90) % 180) - 90  # (-90, 90]
            kind = "horizontal" if abs(ang) < 10 else "vertical" if abs(abs(ang) - 90) < 10 else "oblique"
            lines.append(
                {
                    "p1": [float(x1) / w, float(y1) / h],
                    "p2": [float(x2) / w, float(y2) / h],
                    "length": length / max(h, w),
                    "angle": ang,
                    "kind": kind,
                }
            )
    lines.sort(key=lambda d: -d["length"])
    lines = lines[:60]
    horiz = [ln for ln in lines if ln["kind"] == "horizontal" and ln["length"] > 0.2]
    if not horiz:
        # Nearly level edges are aliased into short collinear pieces by Hough: accept them
        # when, together, they span enough of the frame with a consistent angle.
        short = [ln for ln in lines if ln["kind"] == "horizontal" and ln["length"] > 0.04]
        if short and sum(ln["length"] for ln in short) > 0.3 and float(np.std([ln["angle"] for ln in short])) < 1.5:
            horiz = short
    tilt = None
    if len(horiz) >= 1:
        ws = np.array([ln["length"] for ln in horiz])
        angs = np.array([ln["angle"] for ln in horiz])
        tilt = float(np.average(angs, weights=ws))
    verts = [ln for ln in lines if ln["kind"] == "vertical" and ln["length"] > 0.12]
    vert_dev = None
    if verts:
        devs = [(90 - abs(ln["angle"])) * (1 if ln["angle"] > 0 else -1) for ln in verts]
        vert_dev = float(np.median(np.abs(devs)))
    vp = _vanishing_point([ln for ln in lines if ln["kind"] == "oblique"], w, h)
    counts = {k: sum(1 for ln in lines if ln["kind"] == k) for k in ("horizontal", "vertical", "oblique")}
    return {
        "lines": [
            {k: (round(v, 4) if isinstance(v, float) else v) for k, v in ln.items()} for ln in lines[:25]
        ],
        "counts": counts,
        "horizon_tilt_deg": None if tilt is None else round(tilt, 2),
        "horizon_segment": None if not horiz else {"p1": horiz[0]["p1"], "p2": horiz[0]["p2"]},
        "vertical_deviation_deg": None if vert_dev is None else round(vert_dev, 2),
        "vanishing_point": vp,
        "method": "Canny + probabilistic Hough; VP by RANSAC over oblique segments",
    }


def _vanishing_point(lines: list[dict], w: int, h: int) -> dict | None:
    if len(lines) < 3:
        return None
    rng = np.random.default_rng(3)
    homs = []
    for ln in lines:
        p1 = np.array([ln["p1"][0] * w, ln["p1"][1] * h, 1.0])
        p2 = np.array([ln["p2"][0] * w, ln["p2"][1] * h, 1.0])
        homs.append((np.cross(p1, p2), ln))
    best, best_support = None, 0.0
    for _ in range(min(300, len(lines) * len(lines))):
        i, j = rng.choice(len(homs), 2, replace=False)
        p = np.cross(homs[i][0], homs[j][0])
        if abs(p[2]) < 1e-9:
            continue
        vx, vy = p[0] / p[2], p[1] / p[2]
        if not (-w < vx < 2 * w and -h < vy < 2 * h):
            continue
        support = 0.0
        for _, ln in homs:
            mx = (ln["p1"][0] + ln["p2"][0]) / 2 * w
            my = (ln["p1"][1] + ln["p2"][1]) / 2 * h
            d1 = math.atan2(vy - my, vx - mx)
            d2 = math.radians(ln["angle"])
            diff = abs(math.sin(d1 - d2))
            if diff < math.sin(math.radians(2.5)):
                support += ln["length"]
        if support > best_support:
            best_support, best = support, (vx, vy)
    if best is None or best_support < 0.3:
        return None
    return {
        "x": round(float(best[0]) / w, 4),
        "y": round(float(best[1]) / h, 4),
        "inside_frame": bool(0 <= best[0] <= w and 0 <= best[1] <= h),
        "support": round(best_support, 3),
    }


def histograms(bgr: np.ndarray, bins: int = 128) -> dict:
    out = {}
    for name, idx in (("b", 0), ("g", 1), ("r", 2)):
        out[name] = cv2.calcHist([bgr], [idx], None, [bins], [0, 256]).flatten().astype(int).tolist()
    y = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    out["luma"] = cv2.calcHist([y], [0], None, [bins], [0, 256]).flatten().astype(int).tolist()
    out["bins"] = bins
    return out


def clipped_regions(y: np.ndarray, level: int, above: bool, min_frac: float = 0.002) -> list[np.ndarray]:
    mask = (y >= level) if above else (y <= level)
    mask = cv2.morphologyEx(mask.astype(np.uint8) * 255, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    area_min = min_frac * y.size
    out = []
    for c in sorted(contours, key=cv2.contourArea, reverse=True)[:6]:
        if cv2.contourArea(c) < area_min:
            break
        approx = cv2.approxPolyDP(c, 0.004 * cv2.arcLength(c, True), True)[:, 0, :]
        if len(approx) >= 3:
            out.append(approx[:200])
    return out


# ----------------------------------------------------------------------------- advice


def recommendations(r: dict, exif: dict, lang: str) -> list[dict]:
    recs: list[dict] = []

    def add(rid, severity, fr, en, evidence):
        recs.append({"id": rid, "severity": severity, "text": L(lang, fr, en), "evidence": evidence})

    e, s, n, c, wb, comp = (r[k] for k in ("exposure", "sharpness", "noise", "contrast", "white_balance", "composition"))
    if e["verdict"] == "overexposed":
        add(
            "exposure_over",
            "high",
            "Hautes lumières écrêtées : réduisez l'exposition (-0,7 à -1 IL) ou exposez à droite sans saturer l'histogramme.",
            "Clipped highlights: reduce exposure (-0.7 to -1 EV) or expose to the right without saturating the histogram.",
            f"{e['clipped_highlights_pct']} % px ≥ 250",
        )
    elif e["verdict"] in ("underexposed", "dark"):
        add(
            "exposure_under",
            "medium" if e["verdict"] == "dark" else "high",
            "Image sombre : augmentez l'exposition ou relevez les ombres en post-traitement (attention au bruit). Peut être un choix « low key » volontaire.",
            "Dark image: increase exposure or lift shadows in post (watch noise). May be an intentional low-key choice.",
            f"median {e['median']}",
        )
    elif e["verdict"] == "bright":
        add(
            "exposure_bright",
            "low",
            "Image claire : vérifiez qu'il s'agit d'un choix « high key » ; sinon baissez légèrement l'exposition.",
            "Bright image: check that it is an intentional high-key look; otherwise lower exposure slightly.",
            f"median {e['median']}",
        )
    shutter = exif.get("exposure_time_s")
    focal = exif.get("focal_length_35mm") or exif.get("focal_length_mm")
    if s["verdict"] in ("blurry", "soft"):
        if isinstance(shutter, (int, float)) and isinstance(focal, (int, float)) and shutter > 1.0 / max(1.0, focal):
            add(
                "shutter_handheld",
                "high",
                f"Flou probable de bougé : vitesse 1/{round(1 / shutter)} s plus lente que la règle 1/focale (1/{round(focal)} s). Augmentez la vitesse, stabilisez ou montez l'ISO.",
                f"Likely camera shake: 1/{round(1 / shutter)} s is slower than the 1/focal-length rule (1/{round(focal)} s). Use a faster shutter, stabilise or raise ISO.",
                f"EXIF shutter {shutter}s, focal {focal}mm",
            )
        else:
            add(
                "focus",
                "high" if s["verdict"] == "blurry" else "medium",
                "Netteté insuffisante : vérifiez la mise au point (collimateur sur le sujet), la vitesse d'obturation et la stabilité.",
                "Insufficient sharpness: check focus point placement, shutter speed and stability.",
                f"tenengrad p90 {s['tenengrad_p90']}",
            )
    if n["verdict"] != "low":
        iso = exif.get("iso")
        add(
            "noise",
            "medium" if n["verdict"] == "moderate" else "high",
            "Bruit visible : baissez l'ISO si possible, exposez davantage, ou appliquez une réduction de bruit ciblée."
            + (f" (ISO {iso})" if iso else ""),
            "Visible noise: lower ISO if possible, expose more, or apply targeted noise reduction."
            + (f" (ISO {iso})" if iso else ""),
            f"σ ≈ {n['sigma_8bit']}",
        )
    if c["verdict"] == "low":
        add(
            "contrast_low",
            "low",
            "Contraste faible : une courbe en S légère ou un réglage des points noir/blanc donnera plus de relief.",
            "Low contrast: a gentle S-curve or black/white point adjustment will add depth.",
            f"RMS {c['rms']}",
        )
    if wb["cast"] != ["neutral"]:
        add(
            "white_balance",
            "low",
            f"Dominante estimée ({', '.join(wb['cast'])}) : si non voulue, corrigez la balance des blancs sur une zone neutre.",
            f"Estimated colour cast ({', '.join(wb['cast'])}): if unintended, correct white balance on a neutral area.",
            f"a={wb['neutral_a']} b={wb['neutral_b']}",
        )
    tilt = r["lines"]["horizon_tilt_deg"]
    if tilt is not None and 0.6 < abs(tilt) < 8:
        add(
            "horizon",
            "medium",
            f"Horizon incliné d'environ {abs(tilt):.1f}° : redressez l'image.",
            f"Horizon tilted by about {abs(tilt):.1f}°: straighten the image.",
            f"{tilt}°",
        )
    vd = r["lines"]["vertical_deviation_deg"]
    if vd is not None and 1.5 < vd < 15:
        add(
            "keystone",
            "low",
            f"Verticales convergentes (~{vd:.1f}°) : une correction de perspective peut redresser les lignes (architecture).",
            f"Converging verticals (~{vd:.1f}°): a perspective correction can straighten lines (architecture).",
            f"{vd}°",
        )
    if comp["placement"] == "free" and comp["rule_of_thirds_score"] < 0.3:
        add(
            "composition",
            "low",
            "Le centre d'intérêt estimé n'est ni centré ni sur un point fort des tiers : essayez de recadrer pour le rapprocher d'une intersection.",
            "The estimated centre of interest is neither centred nor on a thirds power point: try cropping to move it closer to an intersection.",
            f"distance {comp['distance_to_power_point']}",
        )
    if not recs:
        add(
            "ok",
            "info",
            "Aucun défaut technique majeur détecté par les mesures algorithmiques.",
            "No major technical issue detected by the algorithmic measurements.",
            "-",
        )
    return recs


# ----------------------------------------------------------------------------- engine


class PhotographyEngine(Engine):
    id = "photography"
    name = "IRIS Photography (OpenCV)"
    task = "photography"
    kind = "local"
    license = "Apache-2.0 (OpenCV) / BSD (NumPy)"
    version = f"opencv {cv2.__version__}"
    description = "Exposure, contrast, colour, white balance, sharpness, noise, composition, lines, histograms."

    def run(self, ctx: EngineContext) -> EngineOutput:
        lang = ctx.language
        work = ctx.work
        y = cv2.cvtColor(work, cv2.COLOR_BGR2GRAY)
        sharp, grid = sharpness_metrics(work)
        comp, sal = composition_metrics(work)
        res = {
            "exposure": exposure_metrics(y),
            "contrast": contrast_metrics(y),
            "saturation": saturation_metrics(work),
            "white_balance": white_balance_metrics(work),
            "sharpness": sharp,
            "noise": noise_sigma(ctx.image),
            "colors": dominant_colors(work, lang=lang),
            "composition": comp,
            "symmetry": symmetry_metrics(work),
            "lines": line_metrics(work),
            "histograms": histograms(work),
            "exif": ctx.exif,
            "thresholds": THRESHOLDS,
        }
        res["recommendations"] = recommendations(res, ctx.exif, lang)
        anns: list[Annotation] = []
        heur = ["Heuristique algorithmique : seuils documentés, à interpréter selon l'intention artistique."]
        if lang != "fr":
            heur = ["Algorithmic heuristic: documented thresholds, interpret according to artistic intent."]

        anns.append(
            Annotation(
                type="grid",
                points=[(0, 0), (1, 1)],
                category="composition",
                title=L(lang, "Grille des tiers", "Rule-of-thirds grid"),
                description=L(
                    lang,
                    f"Placement estimé du sujet : {comp['placement']}. Score des tiers {comp['rule_of_thirds_score']}.",
                    f"Estimated subject placement: {comp['placement']}. Thirds score {comp['rule_of_thirds_score']}.",
                ),
                method="geometry",
                layer="auto:photography",
                created_by="engine",
                data={"rows": 3, "cols": 3},
            )
        )
        sc = comp["subject_centroid"]
        anns.append(
            Annotation(
                type="point",
                points=[(sc["x"], sc["y"])],
                category="composition",
                title=L(lang, "Centre d'intérêt visuel estimé", "Estimated visual centre of interest"),
                description=L(
                    lang,
                    "Barycentre des 10 % de pixels les plus saillants (saillance spectrale). Ce n'est pas une détection d'objet.",
                    "Centroid of the 10% most salient pixels (spectral saliency). Not an object detection.",
                ),
                confidence_kind="heuristic",
                method=comp["method"],
                sources=["Hou & Zhang, CVPR 2007"],
                limitations=heur,
                layer="auto:photography",
                created_by="engine",
            )
        )
        if ctx.add_asset is not None:
            gmax = max(1e-9, float(grid.max()))
            focus = np.sqrt(grid / gmax)
            fid = ctx.add_asset("focus_map", encode_png_rgba(heatmap_rgba(focus, 512, max(8, round(512 * ctx.height / ctx.width)))))
            anns.append(
                Annotation(
                    type="heatmap",
                    points=[(0, 0), (1, 1)],
                    category="sharpness",
                    title=L(lang, "Carte de netteté", "Focus map"),
                    description=L(
                        lang,
                        f"Énergie de gradient (Tenengrad) par tuile 16×16. Verdict : {sharp['verdict']}, profondeur de champ apparente : {sharp['apparent_depth_of_field']}.",
                        f"Gradient energy (Tenengrad) per 16×16 tile. Verdict: {sharp['verdict']}, apparent depth of field: {sharp['apparent_depth_of_field']}.",
                    ),
                    method="Tenengrad per tile",
                    limitations=[
                        L(
                            lang,
                            "Une texture fine peut paraître « nette » même hors mise au point ; un aplat net paraît « flou ».",
                            "Fine texture can look 'sharp' even out of focus; a sharp flat area can look 'blurry'.",
                        )
                    ],
                    layer="auto:photography",
                    created_by="engine",
                    visible=False,
                    data={"asset_id": fid, "opacity": 0.6},
                )
            )
            sid = ctx.add_asset("saliency_map", encode_png_rgba(heatmap_rgba(sal, sal.shape[1] * 4, sal.shape[0] * 4)))
            anns.append(
                Annotation(
                    type="heatmap",
                    points=[(0, 0), (1, 1)],
                    category="composition",
                    title=L(lang, "Carte de saillance", "Saliency map"),
                    description=L(lang, "Zones attirant potentiellement le regard (modèle spectral).", "Areas likely to attract the eye (spectral model)."),
                    method=comp["method"],
                    sources=["Hou & Zhang, CVPR 2007"],
                    limitations=heur,
                    layer="auto:photography",
                    created_by="engine",
                    visible=False,
                    data={"asset_id": sid, "opacity": 0.55},
                )
            )
        lines = res["lines"]
        for ln in [x for x in lines["lines"] if x["kind"] == "oblique"][:6]:
            anns.append(
                Annotation(
                    type="line",
                    points=[tuple(ln["p1"]), tuple(ln["p2"])],
                    category="perspective",
                    title=L(lang, "Ligne directrice", "Leading line"),
                    description=L(lang, f"Segment détecté, angle {ln['angle']:.1f}°.", f"Detected segment, angle {ln['angle']:.1f}°."),
                    method=lines["method"],
                    layer="auto:photography",
                    created_by="engine",
                    data={"angle_deg": ln["angle"]},
                )
            )
        if lines["horizon_tilt_deg"] is not None and lines["horizon_segment"]:
            longest = lines["horizon_segment"]
            anns.append(
                Annotation(
                    type="line",
                    points=[tuple(longest["p1"]), tuple(longest["p2"])],
                    category="composition",
                    title=L(lang, "Horizontale dominante", "Dominant horizontal"),
                    description=L(
                        lang,
                        f"Inclinaison pondérée des horizontales : {lines['horizon_tilt_deg']}°.",
                        f"Length-weighted tilt of horizontals: {lines['horizon_tilt_deg']}°.",
                    ),
                    method=lines["method"],
                    limitations=[L(lang, "Toutes les horizontales ne sont pas l'horizon.", "Not every horizontal is the horizon.")],
                    layer="auto:photography",
                    created_by="engine",
                    color="#7dd3fc",
                    data={"angle_deg": lines["horizon_tilt_deg"]},
                )
            )
        vp = lines["vanishing_point"]
        if vp and vp["inside_frame"]:
            anns.append(
                Annotation(
                    type="point",
                    points=[(vp["x"], vp["y"])],
                    category="perspective",
                    title=L(lang, "Point de fuite estimé", "Estimated vanishing point"),
                    description=L(lang, "Convergence des segments obliques (RANSAC).", "Convergence of oblique segments (RANSAC)."),
                    confidence_kind="heuristic",
                    method=lines["method"],
                    layer="auto:photography",
                    created_by="engine",
                )
            )
        sy = ctx.height / y.shape[0]
        sx = ctx.width / y.shape[1]
        for poly in clipped_regions(y, THRESHOLDS["highlight_level"], True):
            anns.append(
                Annotation(
                    type="highlight",
                    points=pts_from_px([(x * sx, yy * sy) for x, yy in poly], ctx.width, ctx.height),
                    category="exposure",
                    title=L(lang, "Hautes lumières écrêtées", "Clipped highlights"),
                    description=L(lang, "Zone où la luminance atteint ≥ 250/255 : détail probablement perdu.", "Area at luminance ≥ 250/255: detail probably lost."),
                    method="luminance threshold",
                    layer="auto:photography",
                    created_by="engine",
                    color="#f43f5e",
                )
            )
        for poly in clipped_regions(y, THRESHOLDS["shadow_level"], False):
            anns.append(
                Annotation(
                    type="highlight",
                    points=pts_from_px([(x * sx, yy * sy) for x, yy in poly], ctx.width, ctx.height),
                    category="exposure",
                    title=L(lang, "Ombres bouchées", "Crushed shadows"),
                    description=L(lang, "Zone où la luminance est ≤ 5/255.", "Area at luminance ≤ 5/255."),
                    method="luminance threshold",
                    layer="auto:photography",
                    created_by="engine",
                    color="#6366f1",
                )
            )
        return EngineOutput(results=res, annotations=anns)
