"""Evaluation metrics used by the IRIS benchmark suite (pure NumPy, unit-tested)."""

from __future__ import annotations

import numpy as np


def iou(a: list[float], b: list[float]) -> float:
    """IoU of two boxes [x1, y1, x2, y2]."""
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    ua = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / ua if ua > 0 else 0.0


def mask_iou(a: np.ndarray, b: np.ndarray) -> float:
    a, b = a.astype(bool), b.astype(bool)
    u = np.logical_or(a, b).sum()
    return float(np.logical_and(a, b).sum() / u) if u else 0.0


def match_detections(preds: list[dict], gts: list[dict], thr: float = 0.5) -> dict:
    """Greedy matching by descending score. preds: {box, label, score}; gts: {box, label}.

    Returns tp/fp/fn counts, precision, recall, mean IoU of true positives and per-pred
    correctness flags (used for calibration).
    """
    order = sorted(range(len(preds)), key=lambda i: -preds[i].get("score", 0))
    used = set()
    tp, ious, correct = 0, [], [False] * len(preds)
    for i in order:
        p = preds[i]
        best, best_j = 0.0, -1
        for j, g in enumerate(gts):
            if j in used or g["label"] != p["label"]:
                continue
            v = iou(p["box"], g["box"])
            if v > best:
                best, best_j = v, j
        if best >= thr:
            used.add(best_j)
            tp += 1
            ious.append(best)
            correct[i] = True
    fp = len(preds) - tp
    fn = len(gts) - tp
    return {
        "tp": tp,
        "fp": fp,
        "fn": fn,
        "precision": tp / (tp + fp) if tp + fp else 1.0,
        "recall": tp / (tp + fn) if tp + fn else 1.0,
        "mean_iou": float(np.mean(ious)) if ious else 0.0,
        "correct": correct,
    }


def average_precision(preds: list[dict], gts_by_image: dict, thr: float = 0.5) -> float:
    """VOC-style AP (all-point interpolation) for one class across images.

    preds: [{image, box, score}], gts_by_image: {image: [box, ...]}.
    """
    npos = sum(len(v) for v in gts_by_image.values())
    if npos == 0:
        return float("nan")
    preds = sorted(preds, key=lambda p: -p["score"])
    used = {k: [False] * len(v) for k, v in gts_by_image.items()}
    tps, fps = [], []
    for p in preds:
        gts = gts_by_image.get(p["image"], [])
        best, bj = 0.0, -1
        for j, g in enumerate(gts):
            v = iou(p["box"], g)
            if v > best:
                best, bj = v, j
        if best >= thr and not used[p["image"]][bj]:
            used[p["image"]][bj] = True
            tps.append(1)
            fps.append(0)
        else:
            tps.append(0)
            fps.append(1)
    tp = np.cumsum(tps)
    fp = np.cumsum(fps)
    rec = tp / npos
    prec = tp / np.maximum(tp + fp, 1e-9)
    mrec = np.concatenate([[0], rec, [1]])
    mpre = np.concatenate([[0], prec, [0]])
    for i in range(len(mpre) - 2, -1, -1):
        mpre[i] = max(mpre[i], mpre[i + 1])
    idx = np.where(mrec[1:] != mrec[:-1])[0]
    return float(np.sum((mrec[idx + 1] - mrec[idx]) * mpre[idx + 1]))


def levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def cer(pred: str, truth: str) -> float:
    """Character error rate (whitespace-normalized)."""
    p, t = " ".join(pred.split()), " ".join(truth.split())
    return levenshtein(p, t) / max(1, len(t))


def wer(pred: str, truth: str) -> float:
    p, t = pred.split(), truth.split()
    # word-level Levenshtein via tuples
    prev = list(range(len(t) + 1))
    for i, wp in enumerate(p, 1):
        cur = [i]
        for j, wt in enumerate(t, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (wp != wt)))
        prev = cur
    return prev[-1] / max(1, len(t))


def expected_calibration_error(confidences: list[float], correct: list[bool], bins: int = 10) -> dict:
    """ECE with equal-width bins. Returns the ECE and the reliability table."""
    c = np.asarray(confidences, float)
    y = np.asarray(correct, float)
    if len(c) == 0:
        return {"ece": float("nan"), "bins": []}
    edges = np.linspace(0, 1, bins + 1)
    ece, table = 0.0, []
    for lo, hi in zip(edges[:-1], edges[1:], strict=True):
        m = (c > lo) & (c <= hi) if lo > 0 else (c >= lo) & (c <= hi)
        if m.sum() == 0:
            continue
        acc, conf = float(y[m].mean()), float(c[m].mean())
        ece += m.sum() / len(c) * abs(acc - conf)
        table.append({"range": [round(lo, 2), round(hi, 2)], "n": int(m.sum()), "accuracy": round(acc, 4), "confidence": round(conf, 4)})
    return {"ece": float(ece), "bins": table}
