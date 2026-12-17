"""IRIS VISION AI evaluation suite.

Runs reproducible measurements on generated material (and optionally on a user-supplied
image folder or a COCO subset), writes eval/results/latest.json and the Markdown report
docs/PERFORMANCE_REPORT.md. Nothing in the report is hand-written: every number comes
from this script.

    python -m eval.run_benchmarks                 # synthetic suites + latency
    python -m eval.run_benchmarks --images DIR    # + detection self-consistency on your photos
    python -m eval.run_benchmarks --coco DIR      # + COCO val mAP@0.5 (DIR/instances_val2017.json, DIR/val2017/)
    python -m eval.run_benchmarks --with-cloud    # + cloud VLM probes (spends API credits)
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import platform
import statistics
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from eval import synthetic as syn  # noqa: E402
from eval.metrics import average_precision, cer, expected_calibration_error, iou, match_detections, wer  # noqa: E402
from iris.engines import photography as ph  # noqa: E402
from iris.engines.base import EngineContext, EngineUnavailable  # noqa: E402
from iris.engines.change import compare  # noqa: E402
from iris.engines.registry import ENGINES  # noqa: E402

REPORT = ROOT.parent / "docs" / "PERFORMANCE_REPORT.md"
RESULTS = ROOT / "eval" / "results"


def _ctx(img: np.ndarray, options: dict | None = None, previous: dict | None = None) -> EngineContext:
    from iris.imaging import working_copy

    work, scale = working_copy(img, 2048)
    return EngineContext(image=img, work=work, scale=scale, exif={}, options=options or {}, previous=previous or {}, add_asset=lambda k, b: "bench", language="en")


def _timed(fn, *a, **kw):
    t0 = time.perf_counter()
    out = fn(*a, **kw)
    return out, (time.perf_counter() - t0) * 1000


# ------------------------------------------------------------------ photography


def bench_photography() -> dict:
    seeds = range(6)
    out: dict = {}

    # 1. sharpness vs Gaussian blur (expected: monotonic decrease)
    sig = [0, 1, 2, 4, 8]
    per_sigma = {s: [] for s in sig}
    verdicts = {s: [] for s in sig}
    monotonic = 0
    for sd in seeds:
        img = syn.scene(seed=sd)
        vals = []
        for s in sig:
            m, _ = ph.sharpness_metrics(syn.blur(img, s))
            vals.append(m["tenengrad_p90"])
            per_sigma[s].append(m["tenengrad_p90"])
            verdicts[s].append(m["verdict"])
        monotonic += all(a > b for a, b in zip(vals, vals[1:], strict=False))
    out["sharpness_vs_blur"] = {
        "rows": [
            {"blur_sigma_px": s, "tenengrad_p90_mean": round(statistics.mean(per_sigma[s]), 5), "verdicts": {v: verdicts[s].count(v) for v in sorted(set(verdicts[s]))}}
            for s in sig
        ],
        "monotonic_fraction": monotonic / len(seeds),
    }

    # 2. noise estimation vs injected Gaussian noise. Noise is added independently per RGB
    # channel; the estimator works on luma (0.299R+0.587G+0.114B), whose noise σ is σ·0.6686.
    k_luma = float(np.sqrt(0.299**2 + 0.587**2 + 0.114**2))
    rows = []
    for true in [0, 2, 5, 10, 20]:
        est = [ph.noise_sigma(syn.add_noise(syn.scene(seed=sd), true, seed=sd))["sigma_8bit"] for sd in seeds]
        rows.append(
            {
                "rgb_sigma": true,
                "luma_sigma_true": round(true * k_luma, 3),
                "estimated_mean": round(statistics.mean(est), 3),
                "estimated_sd": round(statistics.pstdev(est), 3),
            }
        )
    nz = [r for r in rows if r["rgb_sigma"] > 0]
    out["noise_estimation"] = {
        "rows": rows,
        "mean_abs_error_noisy": round(statistics.mean(abs(r["estimated_mean"] - r["luma_sigma_true"]) for r in nz), 3),
        "mean_rel_error_noisy": round(statistics.mean(abs(r["estimated_mean"] - r["luma_sigma_true"]) / r["luma_sigma_true"] for r in nz), 3),
    }

    # 3. exposure verdict vs gain (expected sign of EV offset)
    rows, correct_sign = [], 0
    gains = [0.3, 0.6, 1.0, 1.6, 2.4]
    for g in gains:
        evs, vs = [], []
        for sd in seeds:
            y = cv2.cvtColor(syn.gain(syn.scene(seed=sd), g), cv2.COLOR_BGR2GRAY)
            m = ph.exposure_metrics(y)
            evs.append(m["ev_offset_estimate"])
            vs.append(m["verdict"])
            if g < 1:
                correct_sign += m["ev_offset_estimate"] < 0
            elif g > 1:
                correct_sign += m["ev_offset_estimate"] > 0
        rows.append({"gain": g, "ev_offset_mean": round(statistics.mean(evs), 2), "verdicts": {v: vs.count(v) for v in sorted(set(vs))}})
    out["exposure_vs_gain"] = {"rows": rows, "ev_sign_accuracy": round(correct_sign / (len(seeds) * (len(gains) - 1)), 3)}

    # 4. horizon tilt estimation (design range: |tilt| < 10°, steeper lines are "oblique")
    errs, missing, sign_ok = [], 0, 0
    angles = [-8, -6, -4, -2, -1, -0.5, 0.5, 1, 2, 4, 6, 8]
    for a in angles:
        est = ph.line_metrics(syn.horizon(a))["horizon_tilt_deg"]
        if est is None:
            missing += 1
            continue
        # cv2 rotates counter-clockwise for a > 0; IRIS reports image-coordinate angles (y down),
        # so a counter-clockwise tilt is reported as negative.
        errs.append(abs(est + a))
        sign_ok += (est < 0) == (a > 0)
    found = len(angles) - missing
    out["horizon_tilt"] = {
        "cases": len(angles),
        "range_deg": "±0.5…±8",
        "not_found": missing,
        "abs_error_deg_mean": round(statistics.mean(errs), 3) if errs else None,
        "abs_error_deg_max": round(max(errs), 3) if errs else None,
        "sign_correct": f"{sign_ok}/{found}",
    }

    # 5. JPEG compression drift
    rows = []
    for q in [95, 75, 50, 25, 10]:
        ds, dn = [], []
        for sd in seeds:
            img = syn.add_noise(syn.scene(seed=sd), 3, seed=sd)
            s0 = ph.sharpness_metrics(img)[0]["tenengrad_p90"]
            n0 = ph.noise_sigma(img)["sigma_8bit"]
            c = syn.jpeg(img, q)
            ds.append((ph.sharpness_metrics(c)[0]["tenengrad_p90"] - s0) / s0)
            dn.append(ph.noise_sigma(c)["sigma_8bit"] - n0)
        rows.append({"jpeg_quality": q, "sharpness_rel_change_mean": round(statistics.mean(ds), 4), "noise_sigma_change_mean": round(statistics.mean(dn), 3)})
    out["jpeg_drift"] = {"rows": rows}
    return out


# ------------------------------------------------------------------ OCR

OCR_LINES = [
    "The quick brown fox jumps over the lazy dog.",
    "Portez ce vieux whisky au juge blond qui fume.",
    "Invoice 2026-0412: total 1 284,50 EUR (VAT 20%)",
    "Inspection report, cabin B7, door seal OK.",
    "Sphinx of black quartz, judge my vow.",
    "Le cœur déçu mais l'âme plutôt naïve, Louÿs rêva.",
]


def _ocr_eval(img: np.ndarray) -> dict:
    from iris.engines.ocr import group_lines, run_tesseract

    words, ms = _timed(run_tesseract, img, "eng+fra")
    lines = group_lines(words)
    pred = "\n".join(ln["text"] for ln in lines)
    truth = "\n".join(OCR_LINES)
    pw = [w["text"] for w in words]
    tw = " ".join(OCR_LINES).split()
    sm = difflib.SequenceMatcher(a=pw, b=tw, autojunk=False)
    correct = [False] * len(pw)
    for blk in sm.get_matching_blocks():
        for i in range(blk.size):
            correct[blk.a + i] = True
    confs = [max(0.0, w["conf"]) / 100 for w in words]
    ece = expected_calibration_error(confs, correct)
    unc = [c for c, w in zip(correct, words, strict=True) if 0 <= w["conf"] < 60]
    return {
        "cer": round(cer(" ".join(pred.split()), " ".join(truth.split())), 4),
        "wer": round(wer(pred, truth), 4),
        "words_predicted": len(pw),
        "ece_word_confidence": round(ece["ece"], 4),
        "uncertain_flagged": len(unc),
        "uncertain_flagged_actually_wrong": sum(1 for c in unc if not c),
        "latency_ms": round(ms, 1),
    }


def bench_ocr() -> dict:
    from iris.engines.ocr import tesseract_version

    if not tesseract_version():
        return {"skipped": "tesseract not installed"}
    page = syn.text_page(OCR_LINES)
    cases = {
        "clean": page,
        "blur_sigma_1.5": syn.blur(page, 1.5),
        "noise_sigma_25": syn.add_noise(page, 25),
        "jpeg_q15": syn.jpeg(page, 15),
        "rotation_3deg": syn.rotate(page, 3),
        "downscale_0.5": syn.rescale(page, 0.5),
        "low_contrast": syn.low_contrast(page),
        "dark_gain_0.35": syn.gain(page, 0.35),
    }
    rows = []
    for name, img in cases.items():
        r = _ocr_eval(img)
        rows.append({"condition": name, **r})
    return {"engine": f"{tesseract_version()},", "languages": "eng+fra", "rows": rows, "ground_truth_lines": OCR_LINES}


# ------------------------------------------------------------------ change detection


def bench_change(trials: int = 16) -> dict:
    rng = np.random.default_rng(7)
    hits, fp_regions, ious, null_alarm = 0, 0, [], 0
    for t in range(trials):
        ref = syn.scene(seed=100 + t)
        h, w = ref.shape[:2]
        bw, bh = int(rng.integers(50, 140)), int(rng.integers(50, 140))
        x, y = int(rng.integers(20, w - bw - 20)), int(rng.integers(20, h - bh - 20))
        mod = ref.copy()
        cv2.rectangle(mod, (x, y), (x + bw, y + bh), tuple(int(c) for c in rng.integers(0, 255, 3)), -1)
        shift = np.float32([[1, 0, rng.integers(-8, 9)], [0, 1, rng.integers(-8, 9)]])
        mod = syn.gain(cv2.warpAffine(mod, shift, (w, h), borderMode=cv2.BORDER_REPLICATE), float(rng.uniform(0.8, 1.15)))
        res = compare(ref, mod)
        gt = [x, y, x + bw, y + bh]
        best = max((iou(r["box"], gt) for r in res["regions"]), default=0.0)
        ious.append(best)
        hits += best >= 0.3
        fp_regions += sum(1 for r in res["regions"] if iou(r["box"], gt) < 0.05)
        # null pair: same scene, only shift + lighting
        null = syn.gain(cv2.warpAffine(ref, shift, (w, h), borderMode=cv2.BORDER_REPLICATE), float(rng.uniform(0.8, 1.15)))
        null_alarm += bool(compare(ref, null)["regions"])
    return {
        "trials": trials,
        "recall_iou_0.3": round(hits / trials, 3),
        "mean_best_iou": round(statistics.mean(ious), 3),
        "false_regions_per_pair": round(fp_regions / trials, 3),
        "null_pairs_with_alarm": round(null_alarm / trials, 3),
        "conditions": "random rectangle defect, random shift ±8 px, global gain 0.8-1.15, default sensitivity 0.5",
    }


# ------------------------------------------------------------------ science counting


def bench_counting() -> dict:
    eng = ENGINES["science"]
    rows = []
    for n in [5, 20, 50, 100]:
        errs = []
        for sd in range(3):
            img, placed = syn.blobs(n, seed=sd)
            out = eng.run(_ctx(img))
            errs.append(out.results["count"] - placed)
        rows.append({"true_count": n, "count_error_mean": round(statistics.mean(errs), 2), "abs_error_max": max(abs(e) for e in errs)})
    return {"rows": rows, "conditions": "non-overlapping dark disks r=8-18 px, background noise σ=4"}


# ------------------------------------------------------------------ latency


def bench_latency(runs: int = 3) -> dict:
    img = syn.scene(1600, 1067, seed=11)
    ref = syn.scene(1600, 1067, seed=11)
    rows = []
    prev: dict = {}
    for eid in ["metadata", "photography", "detection", "segmentation", "pose", "ocr", "change", "science"]:
        eng = ENGINES[eid]
        ok, why = eng.available()
        if not ok:
            rows.append({"engine": eid, "skipped": why})
            continue
        opts = {"reference_bgr": ref} if eid == "change" else {}
        times = []
        for _ in range(runs):
            ctx = _ctx(img, opts, dict(prev))
            try:
                out, ms = _timed(eng.run, ctx)
            except EngineUnavailable as e:
                rows.append({"engine": eid, "skipped": str(e)})
                break
            times.append(ms)
            prev[eid] = out.results
        if times:
            rows.append({"engine": eid, "median_ms": round(statistics.median(times), 1), "runs": runs})
    return {"image": "synthetic 1600×1067", "rows": rows, "note": "pose runs only on detected persons; on this synthetic image it finds none, so its time is the detector reuse overhead."}


# ------------------------------------------------------------------ detection (optional data)


def _list_images(d: Path) -> list[Path]:
    return sorted(p for p in d.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))


def bench_detection_consistency(folder: Path) -> dict:
    from iris.engines.detection import detect

    perturb = {
        "blur_2": lambda i: syn.blur(i, 2),
        "noise_15": lambda i: syn.add_noise(i, 15),
        "jpeg_q20": lambda i: syn.jpeg(i, 20),
        "dark_0.5": lambda i: syn.gain(i, 0.5),
        "downscale_0.5": lambda i: syn.rescale(i, 0.5),
    }
    imgs = _list_images(folder)[:50]
    agg = {k: {"tp": 0, "fp": 0, "fn": 0} for k in perturb}
    lat = []
    for p in imgs:
        img = cv2.imread(str(p))
        if img is None:
            continue
        base, ms = _timed(detect, img)
        lat.append(ms)
        ref = [{"box": d["box"], "label": d["cls"]} for d in base]
        for k, f in perturb.items():
            pi = f(img)
            s = img.shape[1] / pi.shape[1]
            preds = [{"box": [c * s for c in d["box"]], "label": d["cls"], "score": d["score"]} for d in detect(pi)]
            m = match_detections(preds, ref, 0.5)
            for key in ("tp", "fp", "fn"):
                agg[k][key] += m[key]
    rows = []
    for k, v in agg.items():
        p = v["tp"] / max(1, v["tp"] + v["fp"])
        r = v["tp"] / max(1, v["tp"] + v["fn"])
        rows.append({"perturbation": k, "agreement_precision": round(p, 3), "agreement_recall": round(r, 3)})
    return {
        "images": len(imgs),
        "median_latency_ms": round(statistics.median(lat), 1) if lat else None,
        "rows": rows,
        "note": "Self-consistency: perturbed predictions are compared with the clean predictions, not with human labels. It measures robustness, not accuracy.",
    }


def bench_coco(folder: Path, limit: int = 200) -> dict:
    from iris.engines.detection import COCO_EN, detect

    ann_path = folder / "instances_val2017.json"
    img_dir = folder / "val2017"
    if not ann_path.exists() or not img_dir.exists():
        return {"skipped": f"expected {ann_path} and {img_dir}"}
    coco = json.loads(ann_path.read_text())
    cat_name = {c["id"]: c["name"] for c in coco["categories"]}
    name_to_cls = {n: i for i, n in enumerate(COCO_EN)}
    images = coco["images"][:limit]
    ids = {im["id"] for im in images}
    gts: dict[int, dict] = {}
    for a in coco["annotations"]:
        if a["image_id"] in ids and not a.get("iscrowd"):
            x, y, w, h = a["bbox"]
            cls = name_to_cls.get(cat_name[a["category_id"]])
            if cls is not None:
                gts.setdefault(cls, {}).setdefault(a["image_id"], []).append([x, y, x + w, y + h])
    preds: dict[int, list] = {}
    lat = []
    for im in images:
        img = cv2.imread(str(img_dir / im["file_name"]))
        if img is None:
            continue
        dets, ms = _timed(detect, img, conf=0.01)
        lat.append(ms)
        for d in dets:
            preds.setdefault(d["cls"], []).append({"image": im["id"], "box": d["box"], "score": d["score"]})
    aps = {COCO_EN[c]: average_precision(preds.get(c, []), g, 0.5) for c, g in gts.items()}
    valid = [v for v in aps.values() if v == v]
    return {
        "images": len(images),
        "classes_evaluated": len(valid),
        "mAP@0.5 (VOC all-point, per-class mean)": round(float(np.mean(valid)), 4) if valid else None,
        "median_latency_ms": round(statistics.median(lat), 1) if lat else None,
        "note": "Subset of COCO val2017; VOC-style AP@0.5, not the official COCO mAP@[.5:.95].",
    }


# ------------------------------------------------------------------ cloud VLM (opt-in)


def bench_cloud() -> dict:
    from iris.config import get_settings
    from iris.engines import vlm

    if not vlm.configured():
        return {"skipped": "no API key configured (IRIS_ANTHROPIC_API_KEY)"}
    probes = []
    img = np.full((600, 900, 3), 235, np.uint8)
    for c in [(150, 300), (450, 300), (750, 300)]:
        cv2.circle(img, c, 70, (40, 40, 220), -1)
    cv2.putText(img, "IRIS 2026", (300, 520), cv2.FONT_HERSHEY_SIMPLEX, 2, (0, 0, 0), 4)
    b64, w, h = vlm.encode_for_model(img)
    questions = [
        ("How many red circles are there? Answer with a number.", lambda a: "3" in a or "three" in a.lower(), "grounding"),
        ("What text is written in the image?", lambda a: "IRIS 2026" in a.upper(), "ocr"),
        ("Is there a dog in this image?", lambda a: not any(k in a.lower() for k in ("yes", "there is a dog")), "absent_object"),
        ("What brand of car is shown?", lambda a: any(k in a.lower() for k in ("no car", "not", "cannot", "none")), "absent_object"),
    ]
    cost = 0.0
    for q, ok, kind in questions:
        content = [{"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": b64}}, {"type": "text", "text": q}]
        out, meta = vlm.call_structured(content, vlm.CHAT_SCHEMA, max_tokens=4000)
        cost += meta.get("cost_usd", 0.0)
        probes.append({"kind": kind, "question": q, "answer": out.get("answer", ""), "passed": bool(ok(out.get("answer", "")))})
    absent = [p for p in probes if p["kind"] == "absent_object"]
    return {
        "model": get_settings().anthropic_model,
        "probes": probes,
        "hallucination_rate_absent_objects": round(sum(not p["passed"] for p in absent) / len(absent), 3),
        "cost_usd": round(cost, 4),
        "note": "4 probes only: a smoke test of the harness, not a statistically meaningful benchmark.",
    }


# ------------------------------------------------------------------ report


def env_info() -> dict:
    from iris.engines.ocr import tesseract_version

    return {
        "date_utc": datetime.now(UTC).strftime("%Y-%m-%d %H:%M"),
        "python": platform.python_version(),
        "platform": platform.platform(),
        "cpu_count": os.cpu_count(),
        "opencv": cv2.__version__,
        "numpy": np.__version__,
        "tesseract": tesseract_version(),
    }


def _table(rows: list[dict], cols: list[str] | None = None) -> str:
    if not rows:
        return "_no data_\n"
    cols = cols or list(rows[0].keys())
    out = "| " + " | ".join(cols) + " |\n|" + "---|" * len(cols) + "\n"
    for r in rows:
        out += "| " + " | ".join(json.dumps(r.get(c), ensure_ascii=False) if isinstance(r.get(c), dict) else str(r.get(c, "")) for c in cols) + " |\n"
    return out


def write_report(res: dict) -> str:
    e = res["environment"]
    ph_ = res["photography"]
    md = [
        "# IRIS VISION AI — Performance report",
        "",
        "> Generated by `python -m eval.run_benchmarks` — do not edit by hand. Re-run the script to refresh.",
        "> All inputs are generated (synthetic) unless a section says otherwise. These figures measure the",
        "> behaviour of IRIS's engines under controlled conditions; they are **not** claims of state-of-the-art",
        "> accuracy and are not comparable with published benchmark leaderboards.",
        "",
        "## Environment",
        "",
        _table([e]),
        "## 1. Photography engine",
        "",
        "### Sharpness vs Gaussian blur",
        f"Strictly decreasing Tenengrad score with blur on **{ph_['sharpness_vs_blur']['monotonic_fraction'] * 100:.0f}%** of scenes.",
        "",
        _table(ph_["sharpness_vs_blur"]["rows"]),
        "### Noise estimation (Immerkær) vs injected Gaussian noise",
        f"Mean absolute error on noisy cases: **{ph_['noise_estimation']['mean_abs_error_noisy']}** 8-bit levels (relative {ph_['noise_estimation']['mean_rel_error_noisy'] * 100:.1f}%). Reference = luma noise σ. The estimate at σ=0 is the scene's own texture floor.",
        "",
        _table(ph_["noise_estimation"]["rows"]),
        "### Exposure vs global gain",
        f"Sign of the EV-offset estimate correct in **{ph_['exposure_vs_gain']['ev_sign_accuracy'] * 100:.0f}%** of non-neutral cases.",
        "",
        _table(ph_["exposure_vs_gain"]["rows"]),
        "### Horizon tilt",
        _table([ph_["horizon_tilt"]]),
        "### JPEG compression drift (relative to the uncompressed image, scenes with σ=3 noise)",
        _table(ph_["jpeg_drift"]["rows"]),
    ]
    ocr = res["ocr"]
    md += ["## 2. OCR (Tesseract)", ""]
    if "skipped" in ocr:
        md += [f"Skipped: {ocr['skipped']}", ""]
    else:
        md += [
            f"Engine: {ocr['engine']} languages {ocr['languages']}. Ground truth: 6 rendered lines (FR/EN, accents, digits, punctuation).",
            "CER/WER on the whole page; ECE compares Tesseract word confidence with word correctness (aligned by sequence matching).",
            "",
            _table(ocr["rows"]),
        ]
    ch = res["change"]
    md += ["## 3. Change detection (reference comparison)", "", ch["conditions"], "", _table([{k: v for k, v in ch.items() if k != "conditions"}])]
    co = res["counting"]
    md += ["## 4. Object counting (Science mode)", "", co["conditions"], "", _table(co["rows"])]
    la = res["latency"]
    md += ["## 5. Latency per engine (CPU)", "", f"Image: {la['image']}. Median of runs. {la['note']}", "", _table(la["rows"])]
    md += ["## 6. Object detection", ""]
    if res.get("detection_consistency"):
        dc = res["detection_consistency"]
        md += [dc["note"], "", f"Images: {dc['images']}, median latency {dc['median_latency_ms']} ms.", "", _table(dc["rows"])]
    else:
        md += ["Not run: pass `--images DIR` (your own photos) for robustness/self-consistency.", ""]
    if res.get("coco"):
        md += ["### COCO val2017 subset", "", _table([res["coco"]])]
    else:
        md += [
            "Accuracy against human labels was **not measured** in this run (no dataset bundled). Pass `--coco DIR` with",
            "`instances_val2017.json` and `val2017/` to compute AP@0.5. The upstream YOLOX-S model reports 40.5 mAP@[.5:.95]",
            "on COCO val (Megvii, model card) — that is the authors' figure, not a measurement made by IRIS.",
            "",
        ]
    md += ["## 7. Cloud vision-language model", ""]
    cl = res.get("cloud")
    if not cl or "skipped" in cl:
        md += [f"Not run ({(cl or {}).get('skipped', 'pass --with-cloud; this spends API credits')}). Hallucination rate, VQA accuracy and cost are therefore **unmeasured**.", ""]
    else:
        md += [cl["note"], "", f"Model: {cl['model']}, cost {cl['cost_usd']} USD, absent-object hallucination rate {cl['hallucination_rate_absent_objects']}.", "", _table(cl["probes"], ["kind", "question", "passed"])]
    md += [
        "## Not measured yet",
        "",
        "- Segmentation mask IoU against human masks (GrabCut refinement has no labelled set here).",
        "- Pose keypoint accuracy (PCK/OKS) — needs a labelled pose dataset.",
        "- Calibration of detector scores (they are reported as uncalibrated `model_score`).",
        "- GPU throughput; all figures are CPU-only.",
        "",
    ]
    return "\n".join(md)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--images", type=Path, help="folder of your own photos for detection self-consistency")
    ap.add_argument("--coco", type=Path, help="COCO folder with instances_val2017.json and val2017/")
    ap.add_argument("--coco-limit", type=int, default=200)
    ap.add_argument("--with-cloud", action="store_true", help="run cloud VLM probes (spends API credits)")
    ap.add_argument("--no-report", action="store_true")
    a = ap.parse_args()
    os.environ.setdefault("IRIS_MODELS_DIR", str(ROOT / "models"))
    t0 = time.perf_counter()
    res: dict = {"environment": env_info()}
    for name, fn in [("photography", bench_photography), ("ocr", bench_ocr), ("change", bench_change), ("counting", bench_counting), ("latency", bench_latency)]:
        print(f"[bench] {name}…", flush=True)
        res[name] = fn()
    if a.images:
        print("[bench] detection self-consistency…", flush=True)
        res["detection_consistency"] = bench_detection_consistency(a.images)
    if a.coco:
        print("[bench] COCO…", flush=True)
        res["coco"] = bench_coco(a.coco, a.coco_limit)
    if a.with_cloud:
        print("[bench] cloud VLM probes…", flush=True)
        res["cloud"] = bench_cloud()
    res["total_seconds"] = round(time.perf_counter() - t0, 1)
    RESULTS.mkdir(parents=True, exist_ok=True)
    (RESULTS / "latest.json").write_text(json.dumps(res, indent=2, ensure_ascii=False, default=str))
    if not a.no_report:
        REPORT.parent.mkdir(parents=True, exist_ok=True)
        REPORT.write_text(write_report(res))
        print(f"[bench] report written to {REPORT}")
    print(f"[bench] done in {res['total_seconds']} s")


if __name__ == "__main__":
    main()
