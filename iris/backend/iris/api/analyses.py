from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import Analysis, Image, Plan, User, get_db
from ..engines.registry import ENGINES, MODES, plan_engines
from ..imaging import decode_bgr, working_copy
from ..jobs import submit
from ..storage import get_storage
from .deps import audit, current_user, limit_user, owned_image

router = APIRouter(prefix="/api", tags=["analyses"])


class AnalysisIn(BaseModel):
    image_id: str = Field(max_length=32)
    mode: str = Field(default="general", max_length=32)
    engines: list[str] | None = Field(default=None, max_length=12)
    reference_image_id: str | None = Field(default=None, max_length=32)
    translate_to: str | None = Field(default=None, pattern=r"^[a-z]{2}$")
    detection_threshold: float = Field(default=0.35, ge=0.05, le=0.95)
    sensitivity: float = Field(default=0.5, ge=0.0, le=1.0)
    ocr_languages: str | None = Field(default=None, pattern=r"^[a-z_]{3,8}(\+[a-z_]{3,8}){0,4}$")


def analysis_out(a: Analysis, include_results: bool = True) -> dict:
    out = {
        "id": a.id,
        "image_id": a.image_id,
        "mode": a.mode,
        "status": a.status,
        "engines": a.engines,
        "progress": a.progress,
        "error": a.error,
        "cost_usd": round(a.cost_usd or 0, 6),
        "duration_ms": a.duration_ms,
        "created_at": a.created_at.isoformat(),
        "finished_at": a.finished_at.isoformat() if a.finished_at else None,
        "skipped": a.options.get("skipped", []),
    }
    if include_results:
        out["results"] = a.results
    return out


def monthly_usage(db: Session, user_id: str) -> int:
    start = datetime.now(UTC).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return db.scalar(select(func.count()).select_from(Analysis).where(Analysis.user_id == user_id, Analysis.created_at >= start)) or 0


@router.get("/modes")
def modes():
    return {"modes": [{"id": k, "engines": [e.rstrip("?") for e in v]} for k, v in MODES.items()]}


@router.get("/engines")
def engines():
    return {"engines": [e.info() for e in ENGINES.values()]}


@router.post("/analyses")
def create_analysis(
    body: AnalysisIn,
    user: User = Depends(limit_user("analysis", "rate_analysis_per_min")),
    db: Session = Depends(get_db),
):
    if body.mode not in MODES:
        raise HTTPException(422, detail={"code": "unknown_mode"})
    img = owned_image(body.image_id, user, db)
    plan = db.get(Plan, user.plan_code)
    if plan and plan.monthly_analyses is not None and monthly_usage(db, user.id) >= plan.monthly_analyses:
        raise HTTPException(402, detail={"code": "quota_exceeded", "limit": plan.monthly_analyses})
    if body.reference_image_id:
        if body.reference_image_id == img.id:
            raise HTTPException(422, detail={"code": "reference_is_same_image"})
        owned_image(body.reference_image_id, user, db)
    if body.engines:
        unknown = [e for e in body.engines if e not in ENGINES]
        if unknown:
            raise HTTPException(422, detail={"code": "unknown_engine", "engines": unknown})
    prefs = user.settings
    options = {
        "mode": body.mode,
        "language": prefs.language if prefs else "fr",
        "cloud_allowed": bool(prefs and prefs.cloud_ai_enabled),
        "reference_image_id": body.reference_image_id,
        "translate_to": body.translate_to,
        "detection_threshold": body.detection_threshold,
        "sensitivity": body.sensitivity,
        "engines": body.engines,
    }
    if body.ocr_languages:
        options["ocr_languages"] = body.ocr_languages
    preview = None
    if body.mode == "general" and not body.engines:
        # the orchestrator's text heuristic needs more pixels than the thumbnail
        preview, _ = working_copy(decode_bgr(get_storage().get(img.display_key)), 1000)
    planned, skipped = plan_engines(body.mode, options, preview)
    options["skipped"] = skipped
    a = Analysis(
        user_id=user.id,
        image_id=img.id,
        mode=body.mode,
        engines=planned,
        options=options,
        progress=[{"engine": e, "status": "queued"} for e in planned],
    )
    db.add(a)
    db.flush()
    audit(db, user.id, "analysis.create", a.id)
    db.commit()
    submit(a.id)
    return analysis_out(a)


@router.get("/analyses")
def list_analyses(
    image_id: str | None = Query(None, max_length=32),
    limit: int = Query(100, ge=1, le=500),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Analysis, Image.filename).join(Image, Image.id == Analysis.image_id).where(Analysis.user_id == user.id)
    if image_id:
        stmt = stmt.where(Analysis.image_id == image_id)
    rows = db.execute(stmt.order_by(Analysis.created_at.desc()).limit(limit)).all()
    return {"analyses": [{**analysis_out(a, include_results=False), "filename": fn} for a, fn in rows]}


@router.get("/analyses/{analysis_id}")
def get_analysis(analysis_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    a = db.get(Analysis, analysis_id)
    if a is None or a.user_id != user.id:
        raise HTTPException(404, detail={"code": "not_found"})
    return analysis_out(a)


@router.delete("/analyses/{analysis_id}")
def delete_analysis(
    analysis_id: str,
    keep_annotations: bool = Query(False),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    from ..db import AnnotationRow

    a = db.get(Analysis, analysis_id)
    if a is None or a.user_id != user.id:
        raise HTTPException(404, detail={"code": "not_found"})
    if not keep_annotations:
        for row in db.scalars(select(AnnotationRow).where(AnnotationRow.analysis_id == a.id)).all():
            db.delete(row)
    db.delete(a)
    return {"ok": True}
