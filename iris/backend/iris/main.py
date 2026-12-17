"""IRIS VISION AI — FastAPI application. Run: uvicorn iris.main:app --reload"""

from __future__ import annotations

import logging
import threading
import time
import uuid
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from urllib.parse import urlparse

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import select

from . import __version__
from .api import account, analyses, annotations, auth, chat, compare, exports, images
from .config import get_settings
from .db import AuthSession, Image, init_db, session_scope
from .engines import vlm
from .engines.registry import ENGINES
from .storage import get_storage

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("iris")


def purge_expired() -> int:
    """Delete photos whose retention period is over (and their annotations/analyses)."""
    from .api.images import delete_image_files

    now = datetime.now(UTC)
    n = 0
    with session_scope() as s:
        for img in s.scalars(select(Image).where(Image.expires_at.is_not(None), Image.expires_at < now)).all():
            delete_image_files(s, img, get_storage())
            n += 1
        for sess in s.scalars(select(AuthSession).where(AuthSession.expires_at < now)).all():
            s.delete(sess)
    if n:
        log.info("retention purge: %d image(s) deleted", n)
    return n


def _retention_loop(stop: threading.Event) -> None:
    while not stop.wait(get_settings().retention_sweep_seconds):
        try:
            purge_expired()
        except Exception:
            log.exception("retention purge failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    if s.is_production and (len(s.secret_key) < 32 or not s.cookie_secure):
        raise RuntimeError("Production requires IRIS_SECRET_KEY (>=32 chars) and IRIS_COOKIE_SECURE=true")
    init_db()
    purge_expired()
    stop = threading.Event()
    t = threading.Thread(target=_retention_loop, args=(stop,), daemon=True, name="iris-retention")
    t.start()
    log.info("IRIS VISION AI started (env=%s, cloud AI configured=%s)", s.env, vlm.configured())
    yield
    stop.set()


__all__ = ["app", "create_app"]


def create_app() -> FastAPI:
    app = FastAPI(
        title="IRIS VISION AI API",
        version=__version__,
        description="SEE BEYOND THE IMAGE — photo analysis, annotation layer, visual assistant. "
        "All coordinates are normalized to the display image (EXIF orientation applied).",
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def security_and_logging(request: Request, call_next):
        rid = uuid.uuid4().hex[:12]
        t0 = time.perf_counter()
        s = get_settings()
        # CSRF defence in depth (cookies are SameSite=Strict): reject cross-site state changes.
        if request.method in ("POST", "PUT", "PATCH", "DELETE") and "authorization" not in request.headers:
            origin = request.headers.get("origin")
            if origin:
                host = request.headers.get("host", "")
                if origin not in s.allowed_origins and urlparse(origin).netloc != host:
                    return JSONResponse({"detail": {"code": "forbidden_origin"}}, status_code=403)
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers["X-Request-ID"] = rid
        # Log method, route template and status only: no query strings, filenames or bodies.
        route = request.scope.get("route")
        path = getattr(route, "path", "unmatched")
        log.info("%s %s %s %dms rid=%s", request.method, path, response.status_code, (time.perf_counter() - t0) * 1000, rid)
        return response

    @app.exception_handler(RequestValidationError)
    async def validation_handler(request: Request, exc: RequestValidationError):
        errs = [{"loc": e.get("loc"), "msg": e.get("msg")} for e in exc.errors()[:10]]
        return JSONResponse({"detail": {"code": "validation_error", "errors": errs}}, status_code=422)

    @app.exception_handler(HTTPException)
    async def http_handler(request: Request, exc: HTTPException):
        detail = exc.detail if isinstance(exc.detail, dict) else {"code": "error", "message": str(exc.detail)}
        return JSONResponse({"detail": detail}, status_code=exc.status_code, headers=getattr(exc, "headers", None))

    @app.exception_handler(Exception)
    async def unhandled(request: Request, exc: Exception):
        log.exception("unhandled error")
        return JSONResponse({"detail": {"code": "internal_error"}}, status_code=500)

    @app.get("/api/health", tags=["system"])
    def health():
        return {
            "status": "ok",
            "version": __version__,
            "engines": {e.id: e.available()[0] for e in ENGINES.values()},
            "cloud_ai_configured": vlm.configured(),
        }

    for r in (auth.router, images.router, analyses.router, annotations.router, chat.router, exports.router, compare.router, account.router):
        app.include_router(r)
    return app


app = create_app()
