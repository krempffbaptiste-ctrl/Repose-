"""IRIS RECOGNITION — object detection with YOLOX-S (COCO, 80 classes) via OpenCV DNN.

Model: YOLOX (Megvii, Apache-2.0), ONNX export distributed by the OpenCV Model Zoo
(huggingface.co/opencv/object_detection_yolox). Downloaded by scripts/download_models.py.
"""

from __future__ import annotations

import threading

import cv2
import numpy as np

from ..config import get_settings
from ..schemas import Annotation, box_from_px
from .base import Engine, EngineContext, EngineOutput, EngineUnavailable

COCO_EN = [
    "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat", "traffic light",
    "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep", "cow",
    "elephant", "bear", "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee",
    "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove", "skateboard", "surfboard",
    "tennis racket", "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
    "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch",
    "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse", "remote", "keyboard",
    "cell phone", "microwave", "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase",
    "scissors", "teddy bear", "hair drier", "toothbrush",
]  # fmt: skip
COCO_FR = [
    "personne", "vélo", "voiture", "moto", "avion", "bus", "train", "camion", "bateau", "feu de circulation",
    "bouche d'incendie", "panneau stop", "parcmètre", "banc", "oiseau", "chat", "chien", "cheval", "mouton", "vache",
    "éléphant", "ours", "zèbre", "girafe", "sac à dos", "parapluie", "sac à main", "cravate", "valise", "frisbee",
    "skis", "snowboard", "ballon", "cerf-volant", "batte de baseball", "gant de baseball", "skateboard", "planche de surf",
    "raquette de tennis", "bouteille", "verre à vin", "tasse", "fourchette", "couteau", "cuillère", "bol", "banane", "pomme",
    "sandwich", "orange", "brocoli", "carotte", "hot-dog", "pizza", "donut", "gâteau", "chaise", "canapé",
    "plante en pot", "lit", "table", "toilettes", "téléviseur", "ordinateur portable", "souris", "télécommande", "clavier",
    "téléphone", "micro-ondes", "four", "grille-pain", "évier", "réfrigérateur", "livre", "horloge", "vase",
    "ciseaux", "ours en peluche", "sèche-cheveux", "brosse à dents",
]  # fmt: skip

SUPERCATEGORY = {
    **{i: "people" for i in (0,)},
    **{i: "vehicle" for i in range(1, 9)},
    **{i: "outdoor" for i in range(9, 14)},
    **{i: "animal" for i in range(14, 24)},
    **{i: "accessory" for i in range(24, 29)},
    **{i: "sport" for i in range(29, 39)},
    **{i: "kitchen" for i in range(39, 46)},
    **{i: "food" for i in range(46, 56)},
    **{i: "furniture" for i in range(56, 62)},
    **{i: "electronic" for i in range(62, 68)},
    **{i: "appliance" for i in range(68, 73)},
    **{i: "indoor" for i in range(73, 80)},
}

_net_lock = threading.Lock()
_net = None


def _load():
    global _net
    if _net is None:
        path = get_settings().models_dir / "yolox.onnx"
        if not path.exists():
            raise EngineUnavailable("YOLOX model missing: run `python scripts/download_models.py`")
        _net = cv2.dnn.readNet(str(path))
    return _net


def _grids(size: int = 640):
    grids, strides = [], []
    for s in (8, 16, 32):
        n = size // s
        xv, yv = np.meshgrid(np.arange(n), np.arange(n))
        grids.append(np.stack((xv, yv), 2).reshape(-1, 2))
        strides.append(np.full((n * n, 1), s))
    return np.concatenate(grids, 0).astype(np.float32), np.concatenate(strides, 0).astype(np.float32)


_GRID, _STRIDE = _grids()


def detect(bgr: np.ndarray, conf: float = 0.35, nms: float = 0.5) -> list[dict]:
    """Return detections in display-pixel coordinates: {cls, score, box:[x1,y1,x2,y2]}."""
    h, w = bgr.shape[:2]
    r = min(640 / h, 640 / w)
    nh, nw = int(h * r), int(w * r)
    padded = np.full((640, 640, 3), 114.0, np.float32)
    padded[:nh, :nw] = cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_LINEAR).astype(np.float32)
    blob = np.transpose(padded, (2, 0, 1))[None]
    with _net_lock:
        net = _load()
        net.setInput(blob)
        out = net.forward(net.getUnconnectedOutLayersNames())[0][0].copy()
    out[:, :2] = (out[:, :2] + _GRID) * _STRIDE
    out[:, 2:4] = np.exp(out[:, 2:4]) * _STRIDE
    scores = out[:, 4:5] * out[:, 5:]
    cls = scores.argmax(1)
    best = scores.max(1)
    keep = best >= conf
    if not keep.any():
        return []
    b, s, c = out[keep, :4], best[keep], cls[keep]
    xywh = np.stack([b[:, 0] - b[:, 2] / 2, b[:, 1] - b[:, 3] / 2, b[:, 2], b[:, 3]], 1) / r
    idx = cv2.dnn.NMSBoxesBatched(xywh.tolist(), s.tolist(), c.tolist(), conf, nms)
    dets = []
    for i in np.asarray(idx).reshape(-1):
        x, y, bw, bh = xywh[i]
        dets.append(
            {
                "cls": int(c[i]),
                "score": float(s[i]),
                "box": [float(max(0, x)), float(max(0, y)), float(min(w, x + bw)), float(min(h, y + bh))],
            }
        )
    dets.sort(key=lambda d: -d["score"])
    return dets[:100]


def spatial_relations(dets: list[dict], names: list[str], w: int, h: int, lang: str) -> list[str]:
    """Simple geometric relations between the most confident objects (no semantics)."""
    rel = []
    top = dets[:6]
    for i, a in enumerate(top):
        for b in top[i + 1 :]:
            ax1, ay1, ax2, ay2 = a["box"]
            bx1, by1, bx2, by2 = b["box"]
            na, nb = names[a["cls"]], names[b["cls"]]
            ix = max(0, min(ax2, bx2) - max(ax1, bx1))
            iy = max(0, min(ay2, by2) - max(ay1, by1))
            inter = ix * iy
            area_b = (bx2 - bx1) * (by2 - by1)
            area_a = (ax2 - ax1) * (ay2 - ay1)
            if area_b and inter / area_b > 0.85:
                rel.append(f"{nb} {'dans la zone de' if lang == 'fr' else 'within the area of'} {na}")
            elif area_a and inter / area_a > 0.85:
                rel.append(f"{na} {'dans la zone de' if lang == 'fr' else 'within the area of'} {nb}")
            elif inter > 0:
                rel.append(f"{na} {'chevauche' if lang == 'fr' else 'overlaps'} {nb}")
            else:
                acx, bcx = (ax1 + ax2) / 2, (bx1 + bx2) / 2
                acy, bcy = (ay1 + ay2) / 2, (by1 + by2) / 2
                if abs(acx - bcx) / w > abs(acy - bcy) / h:
                    side = ("à gauche de", "left of") if acx < bcx else ("à droite de", "right of")
                else:
                    side = ("au-dessus de", "above") if acy < bcy else ("en dessous de", "below")
                rel.append(f"{na} {side[0] if lang == 'fr' else side[1]} {nb}")
    return rel[:12]


class DetectionEngine(Engine):
    id = "detection"
    name = "YOLOX-S (COCO-80)"
    task = "detection"
    kind = "local"
    license = "Apache-2.0 (YOLOX, Megvii); ONNX via OpenCV Model Zoo"
    version = "object_detection_yolox_2022nov"
    description = "80 COCO object classes. Scores are detector confidences, not calibrated probabilities."

    def available(self) -> tuple[bool, str]:
        ok = (get_settings().models_dir / "yolox.onnx").exists()
        return ok, "ok" if ok else "model file missing (scripts/download_models.py)"

    def run(self, ctx: EngineContext) -> EngineOutput:
        lang = ctx.language
        names = COCO_FR if lang == "fr" else COCO_EN
        thr = float(ctx.options.get("detection_threshold", 0.35))
        dets = detect(ctx.image, conf=thr)
        anns = []
        counts: dict[str, int] = {}
        for d in dets:
            n = names[d["cls"]]
            counts[n] = counts.get(n, 0) + 1
            anns.append(
                Annotation(
                    type="box",
                    points=box_from_px(*d["box"], ctx.width, ctx.height),
                    category=SUPERCATEGORY[d["cls"]],
                    title=n,
                    description=(
                        f"Objet détecté : {n} (classe COCO « {COCO_EN[d['cls']]} »)."
                        if lang == "fr"
                        else f"Detected object: {n} (COCO class '{COCO_EN[d['cls']]}')."
                    ),
                    confidence=round(d["score"], 4),
                    confidence_kind="model_score",
                    method=f"{self.name}, seuil {thr}" if lang == "fr" else f"{self.name}, threshold {thr}",
                    sources=["Ge et al., YOLOX, arXiv:2107.08430", "COCO 2017 label set"],
                    limitations=[
                        "Vocabulaire limité aux 80 classes COCO ; un objet hors vocabulaire n'est pas détecté ou est mal nommé."
                        if lang == "fr"
                        else "Vocabulary limited to 80 COCO classes; out-of-vocabulary objects are missed or misnamed.",
                        "Le score n'est pas une probabilité calibrée." if lang == "fr" else "The score is not a calibrated probability.",
                    ]
                    + (
                        ["Détection de silhouette uniquement : aucune identification de la personne."]
                        if d["cls"] == 0 and lang == "fr"
                        else ["Silhouette detection only: the person is never identified."]
                        if d["cls"] == 0
                        else []
                    ),
                    layer="auto:detection",
                    created_by="engine",
                    data={"class_id": d["cls"], "class_en": COCO_EN[d["cls"]]},
                )
            )
        parts = [f"{v} × {k}" for k, v in sorted(counts.items(), key=lambda kv: -kv[1])]
        summary = (
            ("Objets détectés : " + ", ".join(parts) + ".") if parts else "Aucun objet des 80 classes COCO détecté au-dessus du seuil."
        ) if lang == "fr" else (
            ("Detected objects: " + ", ".join(parts) + ".") if parts else "No object of the 80 COCO classes detected above threshold."
        )
        return EngineOutput(
            results={
                "detections": [
                    {**d, "label": names[d["cls"]], "label_en": COCO_EN[d["cls"]], "annotation_id": a.id}
                    for d, a in zip(dets, anns, strict=True)
                ],
                "counts": counts,
                "relations": spatial_relations(dets, names, ctx.width, ctx.height, lang),
                "summary": summary,
                "threshold": thr,
            },
            annotations=anns,
        )
