"""Integration tests through the HTTP API (real engines, synthetic images, SQLite or Postgres)."""

from __future__ import annotations

import io
import json

import cv2
import numpy as np
from conftest import exif_with_gps, needs_models, register, scene, to_bytes, upload, wait_analysis
from PIL import Image


def test_auth_flow_and_errors(client):
    assert client.get("/api/auth/me").status_code == 401
    register(client)
    me = client.get("/api/auth/me").json()
    assert me["email"] == "alice@example.test" and me["plan"] == "free"
    r = client.post("/api/auth/register", json={"email": "alice@example.test", "password": "another long password"})
    assert r.status_code == 409
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401
    r = client.post("/api/auth/login", json={"email": "alice@example.test", "password": "wrong password!!"})
    assert r.status_code == 401 and r.json()["detail"]["code"] == "invalid_credentials"
    r = client.post("/api/auth/login", json={"email": "ALICE@example.test", "password": "correct horse battery"})
    assert r.status_code == 200
    r = client.post("/api/auth/register", json={"email": "bob@example.test", "password": "short"})
    assert r.status_code == 422


def test_session_cookie_flags(client):
    r = client.post("/api/auth/register", json={"email": "c@example.test", "password": "correct horse battery"})
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=strict" in cookie


def test_upload_validation_and_metadata(client):
    register(client)
    r = client.post("/api/images", files=[("files", ("evil.jpg", b"<?php echo 1; ?>", "image/jpeg"))])
    assert r.status_code == 200 and r.json()["errors"][0]["code"] == "corrupt"
    data = to_bytes(scene(), exif=exif_with_gps())
    out = upload(client, data, name="../../etc/passwd.jpg")
    img = out["images"][0]
    assert img["filename"] == "passwd.jpg"  # path components stripped
    assert img["has_gps"] is False and "gps" not in img["exif"]  # GPS stripped by default
    assert img["exif"]["make"] == "SyntheticCam"
    # original preserved byte-for-byte except GPS removal (pixels identical)
    orig = client.get(img["urls"]["original"]).content
    assert np.array_equal(np.asarray(Image.open(io.BytesIO(orig))), np.asarray(Image.open(io.BytesIO(data))))
    r = client.post(f"/api/images/{img['id']}/strip-metadata", json={"scope": "all"})
    assert r.status_code == 200 and set(r.json()["exif"]) <= {"orientation"}


def test_user_isolation(client):
    register(client, "a@example.test")
    img = upload(client, to_bytes(scene()))["images"][0]
    client.post("/api/auth/logout")
    register(client, "b@example.test")
    for url in (f"/api/images/{img['id']}", f"/api/images/{img['id']}/file", f"/api/images/{img['id']}/annotations", f"/api/images/{img['id']}/export/png"):
        assert client.get(url).status_code == 404, url
    assert client.delete(f"/api/images/{img['id']}").status_code == 404
    assert client.post("/api/analyses", json={"image_id": img["id"], "mode": "photography"}).status_code == 404
    assert client.get("/api/images").json()["images"] == []


def test_photography_analysis_end_to_end(client):
    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    a = client.post("/api/analyses", json={"image_id": img["id"], "mode": "photography"}).json()
    assert a["engines"] == ["metadata", "photography"]
    assert any(s["engine"] == "vlm" for s in a["skipped"])  # never faked
    a = wait_analysis(client, a["id"])
    assert a["status"] == "done", a
    ph = a["results"]["photography"]
    assert ph["sharpness"]["verdict"] == "sharp"
    anns = client.get(f"/api/images/{img['id']}/annotations").json()["annotations"]
    heat = [x for x in anns if x["type"] == "heatmap"]
    assert heat and client.get(f"/api/images/{img['id']}/assets/{heat[0]['data']['asset_id']}").status_code == 200
    hist = client.get("/api/analyses").json()["analyses"]
    assert hist[0]["id"] == a["id"] and hist[0]["filename"] == "scene.jpg"


@needs_models
def test_sport_and_recognition_modes_run_real_models(client):
    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    for mode in ("sport", "recognition"):
        a = wait_analysis(client, client.post("/api/analyses", json={"image_id": img["id"], "mode": mode}).json()["id"])
        assert a["status"] == "done"
        assert all(p["status"] in ("done", "skipped") for p in a["progress"]), a["progress"]


def test_annotations_crud_and_validation(client):
    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    base = f"/api/images/{img['id']}/annotations"
    r = client.post(base, json={"type": "angle", "points": [[0.1, 0.1], [0.2, 0.2]], "category": "x"})
    assert r.status_code == 422
    r = client.post(base, json={"type": "box", "points": [[0.1, 0.1], [0.4, 0.5]], "category": "manual", "title": "<script>x</script>", "created_by": "engine"})
    assert r.status_code == 200
    ann = r.json()
    assert ann["created_by"] == "user"  # cannot impersonate an engine
    r = client.patch(f"{base}/{ann['id']}", json={"points": [[0.2, 0.2], [0.5, 0.6]], "title": "moved"})
    assert r.status_code == 200 and r.json()["data"]["edited_by_user"] is True
    r = client.patch(f"{base}/{ann['id']}", json={"points": [[0.2, 0.2]]})
    assert r.status_code == 422
    client.post(base, json={"type": "measure", "points": [[0.0, 0.5], [0.5, 0.5]], "category": "measure"})
    client.patch(f"/api/images/{img['id']}", json={"calibration": {"px_per_unit": 48, "unit": "cm"}})
    png = client.get(f"/api/images/{img['id']}/export/png")
    assert png.status_code == 200 and png.content[:8] == b"\x89PNG\r\n\x1a\n"
    exported = client.get(f"/api/images/{img['id']}/export/json").json()
    assert exported["format"] == "iris-vision-annotations" and len(exported["annotations"]) == 2
    assert client.delete(f"{base}/{ann['id']}").json() == {"ok": True}
    r = client.post(f"{base}/import", json={"annotations": exported["annotations"] + [{"type": "nope"}]})
    assert r.json() == {"imported": 2, "rejected": 1}
    assert client.post(f"{base}/bulk-delete", json={"category": "manual"}).json()["deleted"] == 1


def test_report_is_escaped_html(client):
    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    client.post(f"/api/images/{img['id']}/annotations", json={"type": "point", "points": [[0.5, 0.5]], "category": "x", "title": "<img src=x onerror=alert(1)>"})
    wait_analysis(client, client.post("/api/analyses", json={"image_id": img["id"], "mode": "photography"}).json()["id"])
    r = client.get(f"/api/images/{img['id']}/export/report")
    assert r.status_code == 200 and "text/html" in r.headers["content-type"]
    assert "<img src=x" not in r.text and "&lt;img src=x" in r.text
    assert "default-src 'none'" in r.headers["content-security-policy"]


def test_local_assistant_answers_from_measurements(client):
    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    r = client.post(f"/api/images/{img['id']}/chat", json={"question": "Quelles sont les couleurs dominantes ?"})
    assert r.status_code == 200
    ans = r.json()["answer"]
    assert ans["meta"]["engine"] == "local" and "#" in ans["content"]
    r = client.post(f"/api/images/{img['id']}/chat", json={"question": "Pourquoi est-ce flou ?", "region": [0.5, 0.1, 0.9, 0.6]})
    assert "zone sélectionnée" in r.json()["answer"]["content"]
    r = client.post(f"/api/images/{img['id']}/chat", json={"question": "Raconte une blague"})
    assert "mode local" in r.json()["answer"]["content"]
    assert len(client.get(f"/api/images/{img['id']}/chat").json()["messages"]) == 6
    assert client.post(f"/api/images/{img['id']}/chat", json={"question": "x", "region": [0, 0, 2, 1]}).status_code == 422


def test_compare_endpoint(client):
    register(client)
    a = scene(seed=5)
    b = a.copy()
    cv2.circle(b, (700, 500), 60, (0, 0, 255), -1)
    ia = upload(client, to_bytes(a, quality=95), name="a.jpg")["images"][0]
    ib = upload(client, to_bytes(b, quality=95), name="b.jpg")["images"][0]
    r = client.post("/api/compare", json={"a": ia["id"], "b": ib["id"]})
    assert r.status_code == 200, r.text
    d = r.json()["difference"]
    assert d["same_scene_likely"] and d["regions"]
    assert client.get(d["map_url"]).status_code == 200
    sim = client.get(f"/api/images/{ia['id']}/similar").json()["results"]
    assert sim[0]["image"]["id"] == ib["id"] and sim[0]["score"] > 0.9


def test_industry_mode_with_reference(client):
    register(client)
    ref = scene(seed=9)
    cur = ref.copy()
    cv2.rectangle(cur, (300, 300), (380, 380), (0, 0, 0), -1)
    ir = upload(client, to_bytes(ref, quality=95), name="ref.jpg")["images"][0]
    ic = upload(client, to_bytes(cur, quality=95), name="cur.jpg")["images"][0]
    a = client.post("/api/analyses", json={"image_id": ic["id"], "mode": "industry", "reference_image_id": ir["id"], "engines": ["change"]}).json()
    a = wait_analysis(client, a["id"])
    assert a["results"]["change"]["regions"], a["results"]["change"]


def test_settings_retention_and_purge(client):
    from datetime import UTC, datetime, timedelta

    from iris.db import Image as ImageRow
    from iris.db import session_scope
    from iris.main import purge_expired

    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    s = client.put("/api/settings", json={"retention_days": 7, "language": "en"}).json()
    assert s["retention_days"] == 7 and s["language"] == "en" and s["cloud_ai_configured"] is False
    assert client.get(f"/api/images/{img['id']}").json()["expires_at"] is not None
    with session_scope() as db:
        db.get(ImageRow, img["id"]).expires_at = datetime.now(UTC) - timedelta(seconds=1)
    assert purge_expired() == 1
    assert client.get(f"/api/images/{img['id']}").status_code == 404


def test_delete_image_removes_files(client):
    from iris.config import get_settings

    register(client)
    img = upload(client, to_bytes(scene()))["images"][0]
    objects = get_settings().data_dir / "objects"
    assert sum(1 for p in objects.rglob("*") if p.is_file()) == 3
    assert client.delete(f"/api/images/{img['id']}").json() == {"ok": True}
    assert sum(1 for p in objects.rglob("*") if p.is_file()) == 0


def test_rate_limit_and_origin_check(client, monkeypatch):
    from iris.config import get_settings

    register(client)
    monkeypatch.setattr(get_settings(), "rate_chat_per_min", 2)
    img = upload(client, to_bytes(scene()))["images"][0]
    codes = [client.post(f"/api/images/{img['id']}/chat", json={"question": "couleurs ?"}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
    r = client.delete(f"/api/images/{img['id']}", headers={"Origin": "https://evil.example"})
    assert r.status_code == 403


def test_plans_are_hypotheses_and_quota(client, monkeypatch):
    plans = client.get("/api/plans").json()
    assert plans["payments_enabled"] is False
    assert all(p["is_hypothesis"] and p["price_cents"] is None for p in plans["plans"])
    register(client)
    from iris.db import Plan, session_scope

    with session_scope() as db:
        db.get(Plan, "free").monthly_analyses = 1
    img = upload(client, to_bytes(scene()))["images"][0]
    assert client.post("/api/analyses", json={"image_id": img["id"], "mode": "photography", "engines": ["metadata"]}).status_code == 200
    r = client.post("/api/analyses", json={"image_id": img["id"], "mode": "photography"})
    assert r.status_code == 402 and r.json()["detail"]["code"] == "quota_exceeded"


def test_delete_account_cascades(client):
    register(client)
    upload(client, to_bytes(scene()))
    assert client.post("/api/auth/delete-account", json={"password": "wrong"}).status_code == 403
    assert client.post("/api/auth/delete-account", json={"password": "correct horse battery"}).status_code == 200
    assert client.get("/api/auth/me").status_code == 401
    r = client.post("/api/auth/login", json={"email": "alice@example.test", "password": "correct horse battery"})
    assert r.status_code == 401


def test_health_and_openapi(client):
    h = client.get("/api/health").json()
    assert h["status"] == "ok" and h["engines"]["photography"] is True and h["engines"]["vlm"] is False
    spec = client.get("/openapi.json").json()
    assert "/api/analyses" in spec["paths"]
    assert json.dumps(spec)


def test_client_ip_honours_forwarded_for_only_from_trusted_proxy(monkeypatch):
    from starlette.requests import Request

    from iris import config
    from iris.api.deps import client_ip

    peer_only = Request({"type": "http", "client": ("127.0.0.1", 1), "headers": [(b"x-forwarded-for", b"6.6.6.6")]})
    assert client_ip(peer_only) == "127.0.0.1"  # default: no proxy trusted, header ignored
    monkeypatch.setenv("IRIS_TRUSTED_PROXIES", '["127.0.0.1/32"]')
    config.get_settings.cache_clear()

    def req(peer: str, xff: str | None) -> Request:
        headers = [(b"x-forwarded-for", xff.encode())] if xff else []
        return Request({"type": "http", "client": (peer, 1234), "headers": headers})

    assert client_ip(req("127.0.0.1", "203.0.113.7")) == "203.0.113.7"  # via the local web proxy
    assert client_ip(req("127.0.0.1", "198.51.100.1, 203.0.113.7")) == "203.0.113.7"  # right-most untrusted hop
    assert client_ip(req("203.0.113.9", "1.2.3.4")) == "203.0.113.9"  # direct client cannot spoof
    assert client_ip(req("127.0.0.1", None)) == "127.0.0.1"
