"""IRIS INDUSTRY / SCIENCE — comparison against a reference image (fully local).

1. Register the inspected image onto the reference (ORB features + RANSAC homography,
   falling back to a plain resize when too few matches are found).
2. Compute a local SSIM map (Wang et al. 2004) and an absolute-difference map.
3. Threshold and group the changes into regions.
"""

from __future__ import annotations

import cv2
import numpy as np

from ..imaging import encode_png_rgba, heatmap_rgba
from ..schemas import Annotation, box_from_px
from .base import Engine, EngineContext, EngineOutput


def align(reference: np.ndarray, moving: np.ndarray) -> tuple[np.ndarray, dict]:
    h, w = reference.shape[:2]
    g1 = cv2.cvtColor(reference, cv2.COLOR_BGR2GRAY)
    g2 = cv2.cvtColor(moving, cv2.COLOR_BGR2GRAY)
    orb = cv2.ORB_create(4000)
    k1, d1 = orb.detectAndCompute(g1, None)
    k2, d2 = orb.detectAndCompute(g2, None)
    info = {"method": "resize", "matches": 0, "inliers": 0}
    if d1 is not None and d2 is not None and len(k1) > 20 and len(k2) > 20:
        matcher = cv2.BFMatcher(cv2.NORM_HAMMING)
        pairs = matcher.knnMatch(d2, d1, k=2)
        good = [m for m, n in (p for p in pairs if len(p) == 2) if m.distance < 0.75 * n.distance]
        info["matches"] = len(good)
        if len(good) >= 25:
            src = np.float32([k2[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
            dst = np.float32([k1[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
            hmat, inl = cv2.findHomography(src, dst, cv2.RANSAC, 4.0)
            if hmat is not None and inl is not None and int(inl.sum()) >= 20:
                info.update(method="orb_homography", inliers=int(inl.sum()))
                return cv2.warpPerspective(moving, hmat, (w, h), borderMode=cv2.BORDER_REPLICATE), info
    return cv2.resize(moving, (w, h), interpolation=cv2.INTER_AREA), info


def ssim_map(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    a = a.astype(np.float64)
    b = b.astype(np.float64)
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    mu_a = cv2.GaussianBlur(a, (11, 11), 1.5)
    mu_b = cv2.GaussianBlur(b, (11, 11), 1.5)
    saa = cv2.GaussianBlur(a * a, (11, 11), 1.5) - mu_a**2
    sbb = cv2.GaussianBlur(b * b, (11, 11), 1.5) - mu_b**2
    sab = cv2.GaussianBlur(a * b, (11, 11), 1.5) - mu_a * mu_b
    return ((2 * mu_a * mu_b + c1) * (2 * sab + c2)) / ((mu_a**2 + mu_b**2 + c1) * (saa + sbb + c2))


def compare(reference: np.ndarray, inspected: np.ndarray, sensitivity: float = 0.5) -> dict:
    """Both inputs BGR. Returns regions in reference pixel coordinates + maps."""
    s = min(1.0, 1600 / max(reference.shape[:2]))
    ref = cv2.resize(reference, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else reference
    mov, info = align(ref, inspected)
    g1 = cv2.GaussianBlur(cv2.cvtColor(ref, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    g2 = cv2.GaussianBlur(cv2.cvtColor(mov, cv2.COLOR_BGR2GRAY), (5, 5), 0)
    # photometric normalisation: match mean/std so global lighting changes are not "defects"
    g2n = np.clip((g2 - g2.mean()) / max(1e-6, g2.std()) * g1.std() + g1.mean(), 0, 255)
    sm = ssim_map(g1, g2n)
    dissim = np.clip((1 - sm) / 2, 0, 1).astype(np.float32)
    thr = 0.08 + (1 - sensitivity) * 0.25
    mask = (dissim > thr).astype(np.uint8) * 255
    k = max(3, int(0.006 * max(mask.shape)))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((k, k), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    area_min = 0.0005 * mask.size
    regions = []
    for c in sorted(contours, key=cv2.contourArea, reverse=True):
        area = cv2.contourArea(c)
        if area < area_min:
            continue
        x, y, w, h = cv2.boundingRect(c)
        score = float(dissim[y : y + h, x : x + w].mean())
        regions.append({"box": [x / s, y / s, (x + w) / s, (y + h) / s], "area_fraction": area / mask.size, "mean_dissimilarity": score})
        if len(regions) >= 30:
            break
    return {
        "global_ssim": float(sm.mean()),
        "changed_fraction": float((mask > 0).mean()),
        "regions": regions,
        "registration": info,
        "threshold": thr,
        "dissimilarity_map": dissim,
    }


class ChangeEngine(Engine):
    id = "change"
    name = "Reference comparison (SSIM)"
    task = "change_detection"
    kind = "local"
    license = "Apache-2.0 (OpenCV)"
    version = f"opencv {cv2.__version__}"
    description = "Registers the image onto a reference and highlights visual differences."

    def run(self, ctx: EngineContext) -> EngineOutput:
        fr = ctx.language == "fr"
        ref = ctx.options.get("reference_bgr")
        if ref is None:
            return EngineOutput(
                results={"skipped": True, "reason": "no reference image selected" if not fr else "aucune image de référence sélectionnée"}
            )
        # Compare in the coordinate frame of the *current* image (current = reference frame here).
        res = compare(ctx.image, ref, float(ctx.options.get("sensitivity", 0.5)))
        anns = []
        for i, r in enumerate(res["regions"]):
            anns.append(
                Annotation(
                    type="box",
                    points=box_from_px(*r["box"], ctx.width, ctx.height),
                    category="difference",
                    title=(f"Différence #{i + 1}" if fr else f"Difference #{i + 1}"),
                    description=(
                        f"Zone différente de la référence ({r['area_fraction']:.2%} de l'image, dissimilarité moyenne {r['mean_dissimilarity']:.2f})."
                        if fr
                        else f"Area differing from the reference ({r['area_fraction']:.2%} of image, mean dissimilarity {r['mean_dissimilarity']:.2f})."
                    ),
                    confidence_kind="none",
                    method=f"SSIM + {res['registration']['method']}",
                    sources=["Wang et al., SSIM, IEEE TIP 2004"],
                    limitations=[
                        "Différence visuelle apparente, pas un diagnostic de défaut : reflets, ombres et parallaxe créent des faux positifs."
                        if fr
                        else "Apparent visual difference, not a defect diagnosis: reflections, shadows and parallax create false positives.",
                    ],
                    layer="auto:change",
                    created_by="engine",
                    color="#f97316",
                    data={"area_fraction": r["area_fraction"], "mean_dissimilarity": r["mean_dissimilarity"]},
                )
            )
        if ctx.add_asset is not None:
            dm = res["dissimilarity_map"]
            aid = ctx.add_asset("difference_map", encode_png_rgba(heatmap_rgba(np.clip(dm * 3, 0, 1), dm.shape[1], dm.shape[0])))
            anns.append(
                Annotation(
                    type="heatmap",
                    points=[(0, 0), (1, 1)],
                    category="difference",
                    title="Carte des différences" if fr else "Difference map",
                    description="1 − SSIM local." if fr else "1 − local SSIM.",
                    method="SSIM",
                    layer="auto:change",
                    created_by="engine",
                    visible=False,
                    data={"asset_id": aid, "opacity": 0.6},
                )
            )
        out = {k: v for k, v in res.items() if k != "dissimilarity_map"}
        out["global_ssim"] = round(out["global_ssim"], 4)
        out["changed_fraction"] = round(out["changed_fraction"], 5)
        return EngineOutput(results=out, annotations=anns)
