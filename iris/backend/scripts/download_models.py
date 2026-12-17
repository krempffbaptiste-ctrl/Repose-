"""Download the local ONNX models used by IRIS (no API key needed).

Models are fetched from the OpenCV Model Zoo on Hugging Face and verified by SHA-256.
Licences: YOLOX (Megvii) Apache-2.0; MediaPipe BlazePose landmark model Apache-2.0.
Usage: python scripts/download_models.py [--dest models]
"""

from __future__ import annotations

import argparse
import hashlib
import sys
import urllib.request
from pathlib import Path

MODELS = {
    "yolox.onnx": (
        "https://huggingface.co/opencv/object_detection_yolox/resolve/main/object_detection_yolox_2022nov.onnx",
        "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063",
    ),
    "pose.onnx": (
        "https://huggingface.co/opencv/pose_estimation_mediapipe/resolve/main/pose_estimation_mediapipe_2023mar.onnx",
        "9d89c599319a18fb7d2e28451a883476164543182bafca5f09eb2cf767ed2f3f",
    ),
}


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dest", default=str(Path(__file__).resolve().parent.parent / "models"))
    args = ap.parse_args()
    dest = Path(args.dest)
    dest.mkdir(parents=True, exist_ok=True)
    ok = True
    for name, (url, digest) in MODELS.items():
        target = dest / name
        if target.exists() and sha256(target) == digest:
            print(f"[ok] {name} already present")
            continue
        print(f"[..] downloading {name}")
        tmp = target.with_suffix(".part")
        urllib.request.urlretrieve(url, tmp)  # noqa: S310 - fixed https URLs
        got = sha256(tmp)
        if got != digest:
            tmp.unlink(missing_ok=True)
            print(f"[!!] checksum mismatch for {name}: {got}", file=sys.stderr)
            ok = False
            continue
        tmp.replace(target)
        print(f"[ok] {name}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
