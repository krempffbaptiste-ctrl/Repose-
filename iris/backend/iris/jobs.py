"""Asynchronous analysis execution.

MVP: an in-process thread pool; each engine's results and annotations are committed as soon
as it finishes, so the client can display detections progressively by polling.
The `submit` function is the seam for a Redis-backed worker queue (see ARCHITECTURE.md).
"""

from __future__ import annotations

import logging
import time
import traceback
from concurrent.futures import ThreadPoolExecutor

from .config import get_settings
from .db import Analysis as AnalysisRow
from .db import AnnotationRow, Asset, Image, session_scope, utcnow
from .engines.base import EngineContext, EngineUnavailable
from .engines.registry import ENGINES
from .imaging import decode_bgr, working_copy
from .storage import get_storage

log = logging.getLogger("iris.jobs")
_executor: ThreadPoolExecutor | None = None


def executor() -> ThreadPoolExecutor:
    global _executor
    if _executor is None:
        _executor = ThreadPoolExecutor(max_workers=get_settings().worker_threads, thread_name_prefix="iris-analysis")
    return _executor


def submit(analysis_id: str, *, synchronous: bool = False) -> None:
    if synchronous:
        run_analysis(analysis_id)
    else:
        executor().submit(run_analysis, analysis_id)


def run_analysis(analysis_id: str) -> None:
    storage = get_storage()
    settings = get_settings()
    t_start = time.perf_counter()
    with session_scope() as s:
        a = s.get(AnalysisRow, analysis_id)
        if a is None:
            return
        img = s.get(Image, a.image_id)
        if img is None:
            a.status, a.error = "error", "image deleted"
            return
        a.status = "running"
        engines = list(a.engines)
        options = dict(a.options)
        user_id, image_id = a.user_id, a.image_id
        display_key, exif, calibration = img.display_key, dict(img.exif), img.calibration
        ref_key = None
        if options.get("reference_image_id"):
            ref = s.get(Image, options["reference_image_id"])
            if ref is not None and ref.user_id == user_id:  # isolation: only the owner's images
                ref_key = ref.display_key
        lang = options.get("language", "fr")

    try:
        image = decode_bgr(storage.get(display_key))
        work, scale = working_copy(image, settings.analysis_max_side)
        if ref_key:
            options["reference_bgr"] = decode_bgr(storage.get(ref_key))
        if calibration:
            options["calibration"] = calibration
    except Exception:
        log.exception("analysis %s: cannot load image", analysis_id)
        _finish(analysis_id, "error", "cannot load image", t_start)
        return

    def add_asset(kind: str, png: bytes) -> str:
        key = storage.new_key(user_id, "png")
        storage.put(key, png)
        with session_scope() as s2:
            asset = Asset(user_id=user_id, image_id=image_id, kind=kind, storage_key=key)
            s2.add(asset)
            s2.flush()
            return asset.id

    ctx = EngineContext(image=image, work=work, scale=scale, exif=exif, options=options, add_asset=add_asset, language=lang)
    any_ok = False
    for eid in engines:
        engine = ENGINES[eid]
        _progress(analysis_id, eid, "running")
        t0 = time.perf_counter()
        try:
            out = engine.run(ctx)
            ms = int((time.perf_counter() - t0) * 1000)
            ctx.previous[eid] = out.results
            with session_scope() as s:
                a = s.get(AnalysisRow, analysis_id)
                if a is None:
                    return  # deleted meanwhile
                res = dict(a.results)
                res[eid] = out.results
                a.results = res
                a.cost_usd = float(a.cost_usd or 0) + out.cost_usd
                for ann in out.annotations:
                    s.add(
                        AnnotationRow(
                            id=ann.id,
                            user_id=user_id,
                            image_id=image_id,
                            analysis_id=analysis_id,
                            payload=ann.model_dump(mode="json"),
                        )
                    )
            _progress(analysis_id, eid, "done", ms=ms, count=len(out.annotations))
            any_ok = True
        except EngineUnavailable as e:
            _progress(analysis_id, eid, "skipped", ms=int((time.perf_counter() - t0) * 1000), error=str(e))
        except Exception as e:  # engine failure must not kill the whole analysis
            log.error("analysis %s engine %s failed: %r", analysis_id, eid, e)
            log.debug("%s", traceback.format_exc())
            _progress(analysis_id, eid, "error", ms=int((time.perf_counter() - t0) * 1000), error=str(e)[:300])
    _finish(analysis_id, "done" if any_ok or not engines else "error", None if any_ok else "no engine succeeded", t_start)


def _progress(analysis_id: str, engine: str, status: str, **extra) -> None:
    with session_scope() as s:
        a = s.get(AnalysisRow, analysis_id)
        if a is None:
            return
        prog = list(a.progress)
        entry = {"engine": engine, "status": status, **extra}
        for i, p in enumerate(prog):
            if p["engine"] == engine:
                prog[i] = entry
                break
        else:
            prog.append(entry)
        a.progress = prog


def _finish(analysis_id: str, status: str, error: str | None, t_start: float) -> None:
    with session_scope() as s:
        a = s.get(AnalysisRow, analysis_id)
        if a is None:
            return
        a.status = status
        a.error = error
        a.duration_ms = int((time.perf_counter() - t_start) * 1000)
        a.finished_at = utcnow()
