"""Unit tests: schema, imaging, photography metrics, comparison, measurement, OCR, metrics."""

from __future__ import annotations

import io
import math

import cv2
import numpy as np
import pytest
from conftest import exif_with_gps, needs_models, scene, to_bytes
from PIL import Image

from eval.metrics import average_precision, cer, expected_calibration_error, iou, match_detections, wer
from iris.engines import photography as ph
from iris.engines.base import EngineContext
from iris.engines.change import compare
from iris.engines.pose import angle_deg
from iris.engines.science import ScienceEngine
from iris.imaging import ImageValidationError, ingest, read_exif, remove_metadata, working_copy
from iris.schemas import Annotation

# ----------------------------------------------------------------------------- schema


def test_annotation_point_counts_and_clamping():
    a = Annotation(type="box", points=[(0.9, 0.8), (0.1, 1.4)], category="x")
    assert a.points == [(0.1, 0.8), (0.9, 1.0)]  # normalized order + clamped
    with pytest.raises(ValueError):
        Annotation(type="angle", points=[(0, 0), (1, 1)], category="x")
    with pytest.raises(ValueError):
        Annotation(type="polygon", points=[(0, 0), (1, 1)], category="x")
    with pytest.raises(ValueError):
        Annotation(type="point", points=[(float("nan"), 0)], category="x")
    with pytest.raises(ValueError):
        Annotation(type="point", points=[(0.1, 0.1)], category="x", confidence=1.5)


# ----------------------------------------------------------------------------- imaging


def _ingest(data, **kw):
    return ingest(data, max_bytes=kw.get("max_bytes", 10_000_000), max_pixels=50_000_000, strip_gps=kw.get("strip_gps", False), strip_all=kw.get("strip_all", False))


def test_ingest_rejects_invalid_files():
    with pytest.raises(ImageValidationError) as e:
        _ingest(b"not an image at all")
    assert e.value.code == "corrupt"
    with pytest.raises(ImageValidationError) as e:
        _ingest(b"")
    assert e.value.code == "empty"
    gif = io.BytesIO()
    Image.new("RGB", (10, 10)).save(gif, format="GIF")
    with pytest.raises(ImageValidationError) as e:
        _ingest(gif.getvalue())
    assert e.value.code == "unsupported_format"
    with pytest.raises(ImageValidationError) as e:
        _ingest(to_bytes(scene()), max_bytes=100)
    assert e.value.code == "too_large"
    # truncated JPEG
    with pytest.raises(ImageValidationError):
        _ingest(to_bytes(scene())[:500])


def test_exif_read_and_gps_removal_is_lossless():
    data = to_bytes(scene(), exif=exif_with_gps(), quality=90)
    ex, has_gps = read_exif(Image.open(io.BytesIO(data)))
    assert has_gps and ex["make"] == "SyntheticCam" and ex["iso"] == 800
    assert abs(ex["gps"]["lat"] - 48.856667) < 1e-4
    stripped = remove_metadata(data, "JPEG", gps_only=True)
    ex2, has_gps2 = read_exif(Image.open(io.BytesIO(stripped)))
    assert not has_gps2 and ex2["make"] == "SyntheticCam"
    # pixels identical: metadata surgery does not re-encode
    a = np.asarray(Image.open(io.BytesIO(data)))
    b = np.asarray(Image.open(io.BytesIO(stripped)))
    assert np.array_equal(a, b)
    allgone = remove_metadata(data, "JPEG", gps_only=False)
    ex3, _ = read_exif(Image.open(io.BytesIO(allgone)))
    assert set(ex3) <= {"orientation"}


def test_ingest_orientation_and_strip_options():
    img = scene(400, 200)
    data = to_bytes(img, exif=exif_with_gps(orientation=6))  # rotate 90° CW on display
    ing = _ingest(data, strip_gps=True)
    assert (ing.width, ing.height) == (200, 400)
    assert not ing.has_gps and "gps" not in ing.exif
    assert len(ing.descriptor) == 64
    ing2 = _ingest(data, strip_all=True)
    assert set(ing2.exif) <= {"orientation"}


def test_png_and_webp_supported():
    for fmt in ("PNG", "WEBP"):
        ing = _ingest(to_bytes(scene(), fmt=fmt))
        assert ing.width == 960


# ----------------------------------------------------------------------------- photography


def test_sharpness_monotonic_with_blur():
    img = scene()
    vals = [ph.sharpness_metrics(cv2.GaussianBlur(img, (0, 0), s) if s else img)[0]["tenengrad_p90"] for s in (0, 1, 2, 4, 8)]
    assert all(a > b for a, b in zip(vals, vals[1:], strict=False)), vals
    assert ph.sharpness_metrics(img)[0]["verdict"] == "sharp"
    assert ph.sharpness_metrics(cv2.GaussianBlur(img, (0, 0), 8))[0]["verdict"] == "blurry"


def test_sharpness_not_fooled_by_darkness():
    img = scene()
    dark = (img * 0.25).astype(np.uint8)
    assert ph.sharpness_metrics(dark)[0]["verdict"] == "sharp"


def test_exposure_verdicts():
    img = scene()
    y = lambda im: cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)  # noqa: E731
    assert ph.exposure_metrics(y((img * 0.2).astype(np.uint8)))["verdict"] in ("underexposed", "dark")
    over = np.clip(img.astype(int) + 160, 0, 255).astype(np.uint8)
    assert ph.exposure_metrics(y(over))["verdict"] == "overexposed"


def test_noise_estimate_tracks_added_noise():
    base = cv2.GaussianBlur(scene(1024, 1024), (0, 0), 1.5)
    rng = np.random.default_rng(1)
    est = []
    for sigma in (0, 3, 6, 12):
        noisy = np.clip(base.astype(np.float32) + rng.normal(0, sigma, base.shape), 0, 255).astype(np.uint8)
        est.append(ph.noise_sigma(noisy)["sigma_8bit"])
    assert all(a < b for a, b in zip(est, est[1:], strict=False)), est
    assert abs(est[2] - 6) < 2.5 and abs(est[3] - 12) < 4, est


def test_dominant_colors_and_names():
    img = np.zeros((100, 100, 3), np.uint8)
    img[:, :70] = (0, 0, 255)  # red (BGR)
    img[:, 70:] = (255, 0, 0)  # blue
    cols = ph.dominant_colors(img, k=2, lang="en")
    assert cols[0]["name"] == "red" and abs(cols[0]["share"] - 0.7) < 0.02
    assert cols[1]["name"] == "blue"


def test_composition_thirds_detection():
    img = np.full((600, 900, 3), 40, np.uint8)
    cv2.circle(img, (300, 200), 40, (255, 255, 255), -1)  # on the top-left power point
    c, _ = ph.composition_metrics(img)
    assert c["placement"] == "thirds", c
    assert c["nearest_power_point"] == {"x": 1 / 3, "y": 1 / 3}


def test_horizon_tilt_measured():
    img = np.full((600, 900, 3), 200, np.uint8)
    img[300:] = 60
    m = cv2.getRotationMatrix2D((450, 300), 4.0, 1.0)
    rot = cv2.warpAffine(img, m, (900, 600), borderMode=cv2.BORDER_REFLECT)
    ln = ph.line_metrics(rot)
    assert ln["horizon_tilt_deg"] is not None and abs(abs(ln["horizon_tilt_deg"]) - 4.0) < 1.0, ln["horizon_tilt_deg"]


def test_white_balance_cast():
    img = np.full((200, 200, 3), 128, np.uint8)
    warm = img.copy()
    warm[..., 0] = 95  # less blue -> warm
    assert "warm" in ph.white_balance_metrics(warm)["cast"]
    assert ph.white_balance_metrics(img)["cast"] == ["neutral"]


def test_photography_engine_full_run():
    img = scene()
    work, s = working_copy(img, 2048)
    assets = []
    out = ph.PhotographyEngine().run(EngineContext(image=img, work=work, scale=s, exif={}, add_asset=lambda k, b: assets.append(k) or k))
    assert {"exposure", "sharpness", "noise", "composition", "histograms", "recommendations"} <= set(out.results)
    assert len(out.results["histograms"]["r"]) == 128
    assert any(a.type == "grid" for a in out.annotations)
    assert "focus_map" in assets and "saliency_map" in assets
    for a in out.annotations:
        assert a.method and a.category


# ----------------------------------------------------------------------------- comparison / science


def test_change_detection_finds_modified_region():
    ref = scene(seed=3)
    mod = ref.copy()
    cv2.rectangle(mod, (100, 400), (220, 520), (0, 255, 255), -1)  # injected "defect"
    # simulate a small camera shift so registration is exercised
    m = np.float32([[1, 0, 6], [0, 1, -4]])
    mod = cv2.warpAffine(mod, m, (ref.shape[1], ref.shape[0]), borderMode=cv2.BORDER_REPLICATE)
    res = compare(ref, mod)
    assert res["registration"]["method"] == "orb_homography"
    assert res["regions"], res
    best = max(iou(r["box"], [100, 400, 220, 520]) for r in res["regions"])
    assert best > 0.4, best
    same = compare(ref, ref.copy())
    assert same["changed_fraction"] < 0.001


def test_science_counts_and_calibrates():
    img = np.full((500, 700, 3), 230, np.uint8)
    centers = [(100, 100), (300, 120), (500, 300), (200, 380), (600, 100), (420, 420)]
    for c in centers:
        cv2.circle(img, c, 20, (30, 30, 30), -1)
    ctx = EngineContext(image=img, work=img, scale=1.0, exif={}, options={"calibration": {"px_per_unit": 10.0, "unit": "mm"}})
    out = ScienceEngine().run(ctx)
    assert out.results["count"] == 6
    d = out.results["blobs"][0]["equivalent_diameter_units"]
    assert abs(d - 4.0) < 0.2, d  # 40 px / 10 px/mm


def test_pose_angle_math():
    assert angle_deg((1, 0), (0, 0), (0, 1)) == pytest.approx(90)
    assert angle_deg((1, 0), (0, 0), (-1, 0)) == pytest.approx(180)
    assert math.isnan(angle_deg((0, 0), (0, 0), (1, 1)))


# ----------------------------------------------------------------------------- OCR


def _text_image(text: str) -> np.ndarray:
    from PIL import ImageDraw, ImageFont

    img = Image.new("RGB", (1400, 200), "white")
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 56)
    d.text((40, 60), text, fill="black", font=f)
    return cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2BGR)


@pytest.mark.skipif(not __import__("shutil").which("tesseract"), reason="tesseract not installed")
def test_ocr_reads_rendered_text():
    from iris.engines.ocr import OcrEngine

    truth = "Analyse photographique 2026"
    img = _text_image(truth)
    out = OcrEngine().run(EngineContext(image=img, work=img, scale=1.0, exif={}))
    assert cer(out.results["full_text"], truth) < 0.1, out.results["full_text"]
    assert out.annotations and out.annotations[0].confidence_kind == "ocr_score"


# ----------------------------------------------------------------------------- detection / pose (real models)


@needs_models
def test_detector_on_blank_image_returns_nothing():
    from iris.engines.detection import detect

    assert detect(np.full((480, 640, 3), 127, np.uint8)) == []


@needs_models
def test_orchestrator_plans_and_skips():
    from iris.engines.registry import plan_engines

    planned, skipped = plan_engines("sport", {"cloud_allowed": False})
    assert planned == ["metadata", "detection", "pose"]
    assert any(s["engine"] == "vlm" for s in skipped)
    planned, skipped = plan_engines("industry", {"cloud_allowed": True})
    assert "change" not in planned and "vlm" not in planned  # no reference, no key
    planned, skipped = plan_engines("general", {}, scene())
    assert "ocr" not in planned and any(x["engine"] == "ocr" for x in skipped)
    doc = np.full((1000, 800, 3), 255, np.uint8)
    for i in range(12):
        cv2.putText(doc, f"Lorem ipsum dolor sit amet {i}", (30, 60 + i * 70), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (0, 0, 0), 2)
    planned, _ = plan_engines("general", {}, doc)
    assert "ocr" in planned


# ----------------------------------------------------------------------------- vlm (no network)


def test_vlm_resize_matches_documented_examples():
    from iris.engines.vlm import resized_size

    assert resized_size(1920, 1080, 1568, 1568) == (1456, 819)
    assert resized_size(1075, 1520, 1568, 1568) == (924, 1307)
    assert resized_size(800, 600) == (800, 600)


def test_vlm_unavailable_without_key():
    from iris.engines.base import EngineUnavailable
    from iris.engines.vlm import VlmEngine

    eng = VlmEngine()
    assert eng.available()[0] is False
    with pytest.raises(EngineUnavailable):
        eng.run(EngineContext(image=scene(), work=scene(), scale=1, exif={}, options={"cloud_allowed": True}))


def test_vlm_box_mapping(monkeypatch):
    """The mapping from model pixels to normalized coordinates (call mocked, no fake product output)."""
    from iris.engines import vlm

    monkeypatch.setattr(vlm, "configured", lambda: True)
    captured = {}

    def fake_call(content, schema, max_tokens=16000):
        captured["n"] = len(content)
        return (
            {
                "scene_description": "s",
                "elements": [
                    {"label": "a", "category": "object", "description": "d", "visual_evidence": "e", "certainty": "high", "bbox_px": [100, 50, 300, 150], "limitations": ""},
                    {"label": "b", "category": "other", "description": "d", "visual_evidence": "e", "certainty": "low", "bbox_px": [], "limitations": ""},
                ],
                "observations": [],
                "suggestions": [],
                "not_determinable": [],
            },
            {"model": "m", "cost_usd": 0.01, "stop_reason": "end_turn", "input_tokens": 1, "output_tokens": 1},
        )

    monkeypatch.setattr(vlm, "call_structured", fake_call)
    img = scene(4000, 3000)  # larger than the model limit -> resized
    out = vlm.VlmEngine().run(EngineContext(image=img, work=img, scale=1, exif={}, options={"cloud_allowed": True}))
    nw, nh = out.results["image_size_sent"]
    assert (nw, nh) == vlm.resized_size(4000, 3000)
    assert len(out.annotations) == 1  # element without a box is not drawn
    (x1, y1), (x2, y2) = out.annotations[0].points
    assert x1 == pytest.approx(100 / nw) and y2 == pytest.approx(150 / nh)
    assert out.annotations[0].confidence is None and out.annotations[0].confidence_kind == "verbal"


# ----------------------------------------------------------------------------- eval metrics


def test_metrics():
    assert iou([0, 0, 10, 10], [5, 0, 15, 10]) == pytest.approx(1 / 3)
    m = match_detections(
        [{"box": [0, 0, 10, 10], "label": "a", "score": 0.9}, {"box": [50, 50, 60, 60], "label": "a", "score": 0.4}],
        [{"box": [1, 1, 10, 10], "label": "a"}, {"box": [100, 100, 110, 110], "label": "a"}],
    )
    assert (m["tp"], m["fp"], m["fn"]) == (1, 1, 1) and m["correct"] == [True, False]
    ap = average_precision([{"image": 0, "box": [0, 0, 10, 10], "score": 0.9}], {0: [[0, 0, 10, 10]]})
    assert ap == pytest.approx(1.0)
    assert cer("hello", "hello") == 0 and cer("helo", "hello") == pytest.approx(0.2)
    assert wer("a b c", "a x c") == pytest.approx(1 / 3)
    e = expected_calibration_error([0.9, 0.9, 0.1, 0.1], [True, True, False, False])
    assert e["ece"] == pytest.approx(0.1)


# ------------------------------------------------- regressions found by eval/run_benchmarks.py


def test_ev_offset_sign_follows_brightness():
    from eval import synthetic as syn

    y_dark = cv2.cvtColor(syn.gain(scene(seed=1), 0.4), cv2.COLOR_BGR2GRAY)
    y_bright = cv2.cvtColor(syn.gain(scene(seed=1), 2.0), cv2.COLOR_BGR2GRAY)
    assert ph.exposure_metrics(y_dark)["ev_offset_estimate"] < 0 < ph.exposure_metrics(y_bright)["ev_offset_estimate"]


def test_noise_estimate_is_not_biased_low_on_strong_noise():
    from eval import synthetic as syn

    luma_true = 20 * float(np.sqrt(0.299**2 + 0.587**2 + 0.114**2))
    est = ph.noise_sigma(syn.add_noise(scene(seed=2), 20, seed=2))["sigma_8bit"]
    assert abs(est - luma_true) / luma_true < 0.15, est


def test_small_horizon_tilt_is_found():
    from eval import synthetic as syn

    for a in (-1.0, 1.0):
        est = ph.line_metrics(syn.horizon(a))["horizon_tilt_deg"]
        assert est is not None and abs(est + a) < 0.6, (a, est)


def test_session_token_hash_is_peppered(tmp_path, monkeypatch):
    from iris import config, security

    a = security.hash_token("tok")
    monkeypatch.setenv("IRIS_SECRET_KEY", "another-secret-key-another-secret-key-0123")
    config.get_settings.cache_clear()
    assert security.hash_token("tok") != a  # depends on the server secret, not only on the token
    monkeypatch.setenv("IRIS_SECRET_KEY", "")
    monkeypatch.setenv("IRIS_ENV", "production")
    config.get_settings.cache_clear()
    with pytest.raises(RuntimeError):
        security.hash_token("tok")
