"""Test fixtures. Every test image is synthetic (generated here): no personal data."""

from __future__ import annotations

import io
import os
import sys
import time
from pathlib import Path

import cv2
import numpy as np
import pytest
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))


@pytest.fixture(autouse=True)
def _env(tmp_path, monkeypatch):
    monkeypatch.setenv("IRIS_ENV", "test")
    monkeypatch.setenv("IRIS_DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setenv("IRIS_DATABASE_URL", os.environ.get("IRIS_TEST_DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}"))
    monkeypatch.setenv("IRIS_MODELS_DIR", str(ROOT / "models"))
    monkeypatch.setenv("IRIS_SECRET_KEY", "test-secret-key-test-secret-key-0123456789")
    monkeypatch.setenv("IRIS_ANTHROPIC_API_KEY", "")
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    from iris import config, db, storage
    from iris.security import rate_limiter

    config.get_settings.cache_clear()
    db.reset_engine()
    storage.reset_storage()
    rate_limiter.reset()
    if os.environ.get("IRIS_TEST_DATABASE_URL", "").startswith("postgresql"):
        db.Base.metadata.drop_all(db.get_engine())  # fresh schema per test on a shared server
    yield
    db.reset_engine()
    config.get_settings.cache_clear()


def models_present() -> bool:
    return (ROOT / "models" / "yolox.onnx").exists() and (ROOT / "models" / "pose.onnx").exists()


needs_models = pytest.mark.skipif(not models_present(), reason="ONNX models not downloaded")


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


def to_bytes(bgr: np.ndarray, fmt: str = "JPEG", exif: bytes | None = None, **kw) -> bytes:
    pil = Image.fromarray(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
    buf = io.BytesIO()
    if exif is not None:
        kw["exif"] = exif
    pil.save(buf, format=fmt, **kw)
    return buf.getvalue()


def exif_with_gps(orientation: int = 1) -> bytes:
    ex = Image.Exif()
    ex[0x010F] = "SyntheticCam"  # Make
    ex[0x0110] = "Model T"  # Model
    ex[0x0112] = orientation
    ifd = ex.get_ifd(0x8769)
    ifd[0x829A] = 1 / 30  # ExposureTime
    ifd[0x829D] = 2.8  # FNumber
    ifd[0x8827] = 800  # ISO
    ifd[0x920A] = 50.0  # FocalLength
    gps = ex.get_ifd(0x8825)
    gps[1] = "N"
    gps[2] = (48.0, 51.0, 24.0)
    gps[3] = "E"
    gps[4] = (2.0, 21.0, 7.0)
    return ex.tobytes()


@pytest.fixture
def client():
    from fastapi.testclient import TestClient

    from iris.main import create_app

    with TestClient(create_app(), base_url="http://testserver") as c:
        yield c


def register(client, email="alice@example.test", password="correct horse battery"):
    r = client.post("/api/auth/register", json={"email": email, "password": password, "display_name": "Test"})
    assert r.status_code == 200, r.text
    return r.json()


def upload(client, data: bytes, name="scene.jpg", mime="image/jpeg"):
    r = client.post("/api/images", files=[("files", (name, data, mime))])
    assert r.status_code == 200, r.text
    return r.json()


def wait_analysis(client, aid: str, timeout: float = 120) -> dict:
    t0 = time.time()
    while time.time() - t0 < timeout:
        a = client.get(f"/api/analyses/{aid}").json()
        if a["status"] in ("done", "error"):
            return a
        time.sleep(0.2)
    raise AssertionError("analysis timeout")
