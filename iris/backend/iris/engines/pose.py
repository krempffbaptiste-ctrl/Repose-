"""IRIS SPORT — human pose estimation (MediaPipe BlazePose landmark model, ONNX, Apache-2.0).

Pipeline: YOLOX person boxes -> square upright crop -> 33 BlazePose landmarks -> joint angles.
Observational only: no medical or biomechanical diagnosis, no identification.
"""

from __future__ import annotations

import math
import threading

import cv2
import numpy as np

from ..config import get_settings
from ..schemas import Annotation, pts_from_px
from .base import Engine, EngineContext, EngineOutput, EngineUnavailable
from .detection import detect

LANDMARKS = [
    "nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye", "right_eye_outer",
    "left_ear", "right_ear", "mouth_left", "mouth_right", "left_shoulder", "right_shoulder", "left_elbow",
    "right_elbow", "left_wrist", "right_wrist", "left_pinky", "right_pinky", "left_index", "right_index",
    "left_thumb", "right_thumb", "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle",
    "right_ankle", "left_heel", "right_heel", "left_foot_index", "right_foot_index",
]  # fmt: skip
# Skeleton without the face mesh points (privacy-friendly and less cluttered).
EDGES = [
    (11, 12), (11, 13), (13, 15), (12, 14), (14, 16), (11, 23), (12, 24), (23, 24), (23, 25), (25, 27),
    (24, 26), (26, 28), (27, 29), (29, 31), (27, 31), (28, 30), (30, 32), (28, 32), (15, 19), (16, 20),
]  # fmt: skip
BODY = sorted({i for e in EDGES for i in e} | {0})

JOINTS = {
    "left_elbow": (11, 13, 15),
    "right_elbow": (12, 14, 16),
    "left_shoulder": (13, 11, 23),
    "right_shoulder": (14, 12, 24),
    "left_hip": (11, 23, 25),
    "right_hip": (12, 24, 26),
    "left_knee": (23, 25, 27),
    "right_knee": (24, 26, 28),
}
JOINT_FR = {
    "left_elbow": "coude gauche",
    "right_elbow": "coude droit",
    "left_shoulder": "épaule gauche",
    "right_shoulder": "épaule droite",
    "left_hip": "hanche gauche",
    "right_hip": "hanche droite",
    "left_knee": "genou gauche",
    "right_knee": "genou droit",
}

_lock = threading.Lock()
_net = None


def _load():
    global _net
    if _net is None:
        p = get_settings().models_dir / "pose.onnx"
        if not p.exists():
            raise EngineUnavailable("Pose model missing: run `python scripts/download_models.py`")
        _net = cv2.dnn.readNet(str(p))
    return _net


def angle_deg(a, b, c) -> float:
    """Angle ABC in degrees (2D, image plane)."""
    v1 = np.asarray(a, float) - np.asarray(b, float)
    v2 = np.asarray(c, float) - np.asarray(b, float)
    d = np.linalg.norm(v1) * np.linalg.norm(v2)
    if d == 0:
        return float("nan")
    return math.degrees(math.acos(float(np.clip(v1 @ v2 / d, -1, 1))))


def estimate(bgr: np.ndarray, box: list[float]) -> dict | None:
    x1, y1, x2, y2 = box
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
    side = max(x2 - x1, y2 - y1) * 1.25
    k = 256 / side
    m = np.array([[k, 0, 128 - cx * k], [0, k, 128 - cy * k]], np.float32)
    crop = cv2.warpAffine(bgr, m, (256, 256), borderValue=(0, 0, 0))
    blob = (cv2.cvtColor(crop, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0)[None]
    with _lock:
        net = _load()
        net.setInput(blob)
        outs = net.forward(net.getUnconnectedOutLayersNames())
    conf = float(outs[1].reshape(-1)[0])
    if conf < 0.5:
        return None
    lm = outs[0].reshape(-1, 5)[:33]
    vis = 1 / (1 + np.exp(-lm[:, 3]))
    pts = (lm[:, :2] - 128) / k + [cx, cy]
    return {"confidence": conf, "points": pts, "visibility": vis}


class PoseEngine(Engine):
    id = "pose"
    name = "BlazePose landmarks (MediaPipe)"
    task = "pose"
    kind = "local"
    license = "Apache-2.0 (MediaPipe); ONNX via OpenCV Model Zoo"
    version = "pose_estimation_mediapipe_2023mar"
    description = "33 body landmarks per person, 2D joint angles in the image plane."

    def available(self) -> tuple[bool, str]:
        s = get_settings()
        ok = (s.models_dir / "pose.onnx").exists() and (s.models_dir / "yolox.onnx").exists()
        return ok, "ok" if ok else "model files missing (scripts/download_models.py)"

    def run(self, ctx: EngineContext) -> EngineOutput:
        lang = ctx.language
        fr = lang == "fr"
        prev = ctx.previous.get("detection")
        if prev:
            persons = [d for d in prev["detections"] if d["cls"] == 0]
        else:
            persons = [d for d in detect(ctx.image) if d["cls"] == 0]
        persons = persons[: int(ctx.options.get("max_people", 6))]
        people, anns = [], []
        for pi, p in enumerate(persons):
            est = estimate(ctx.image, p["box"])
            if est is None:
                continue
            pts, vis = est["points"], est["visibility"]
            angles = {}
            for name, (a, b, c) in JOINTS.items():
                if min(vis[a], vis[b], vis[c]) >= 0.6:
                    angles[name] = round(angle_deg(pts[a], pts[b], pts[c]), 1)
            sh = (pts[11] + pts[12]) / 2
            hp = (pts[23] + pts[24]) / 2
            trunk = math.degrees(math.atan2(sh[0] - hp[0], hp[1] - sh[1]))  # 0 = vertical
            sh_tilt = math.degrees(math.atan2(pts[11][1] - pts[12][1], pts[11][0] - pts[12][0]))
            sh_tilt = ((sh_tilt + 90) % 180) - 90
            person = {
                "index": pi,
                "box": p["box"],
                "pose_confidence": round(est["confidence"], 3),
                "landmarks": [
                    {"name": LANDMARKS[i], "x": float(pts[i][0] / ctx.width), "y": float(pts[i][1] / ctx.height), "visibility": round(float(vis[i]), 3)}
                    for i in BODY
                ],
                "joint_angles_deg": angles,
                "trunk_inclination_deg": round(trunk, 1),
                "shoulder_line_tilt_deg": round(sh_tilt, 1),
            }
            people.append(person)
            idx = {i: n for n, i in enumerate(BODY)}
            anns.append(
                Annotation(
                    type="keypoints",
                    points=pts_from_px([pts[i] for i in BODY], ctx.width, ctx.height),
                    category="pose",
                    title=(f"Squelette articulaire #{pi + 1}" if fr else f"Joint skeleton #{pi + 1}"),
                    description=(
                        f"Inclinaison du tronc {person['trunk_inclination_deg']}° (0° = vertical), ligne d'épaules {person['shoulder_line_tilt_deg']}°."
                        if fr
                        else f"Trunk inclination {person['trunk_inclination_deg']}° (0° = vertical), shoulder line {person['shoulder_line_tilt_deg']}°."
                    ),
                    confidence=round(est["confidence"], 3),
                    confidence_kind="model_score",
                    method=self.name,
                    sources=["Bazarevsky et al., BlazePose, arXiv:2006.10204"],
                    limitations=[
                        "Angles 2D dans le plan de l'image : la perspective et l'orientation du corps les déforment."
                        if fr
                        else "2D angles in the image plane: perspective and body orientation distort them.",
                        "Observation visuelle, pas une évaluation médicale ou biomécanique."
                        if fr
                        else "Visual observation, not a medical or biomechanical assessment.",
                    ],
                    layer="auto:pose",
                    created_by="engine",
                    color="#22d3ee",
                    data={
                        "edges": [[idx[a], idx[b]] for a, b in EDGES],
                        "names": [LANDMARKS[i] for i in BODY],
                        "visibility": [round(float(vis[i]), 3) for i in BODY],
                    },
                )
            )
            for name, val in angles.items():
                a, b, c = JOINTS[name]
                label = JOINT_FR[name] if fr else name.replace("_", " ")
                anns.append(
                    Annotation(
                        type="angle",
                        points=pts_from_px([pts[a], pts[b], pts[c]], ctx.width, ctx.height),
                        category="joint-angle",
                        title=f"{label} {val:.0f}°",
                        description=(
                            f"Angle articulaire estimé ({label}) : {val}° dans le plan de l'image."
                            if fr
                            else f"Estimated joint angle ({label}): {val}° in the image plane."
                        ),
                        confidence_kind="none",
                        method=self.name,
                        limitations=["Estimation 2D." if fr else "2D estimate."],
                        layer="auto:pose",
                        created_by="engine",
                        visible=name.endswith("knee") or name.endswith("elbow"),
                        data={"angle_deg": val, "joint": name, "person": pi},
                    )
                )
        return EngineOutput(results={"people": people, "count": len(people)}, annotations=anns)
