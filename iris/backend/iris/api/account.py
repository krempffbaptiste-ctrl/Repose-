from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import Analysis, AnnotationRow, Image, Plan, User, UserSettings, get_db
from ..engines import vlm
from .analyses import monthly_usage
from .deps import audit, current_user

router = APIRouter(prefix="/api", tags=["account"])


def settings_out(s: UserSettings) -> dict:
    return {
        "language": s.language,
        "retention_days": s.retention_days,
        "strip_gps_on_upload": s.strip_gps_on_upload,
        "strip_all_exif_on_upload": s.strip_all_exif_on_upload,
        "cloud_ai_enabled": s.cloud_ai_enabled,
        "allow_training_use": s.allow_training_use,
        "cloud_ai_configured": vlm.configured(),
        "cloud_ai_model": get_settings().anthropic_model if vlm.configured() else None,
    }


class SettingsIn(BaseModel):
    language: str | None = Field(default=None, pattern="^(fr|en)$")
    retention_days: int | None = Field(default=None, ge=1, le=3650)
    clear_retention: bool = False
    strip_gps_on_upload: bool | None = None
    strip_all_exif_on_upload: bool | None = None
    cloud_ai_enabled: bool | None = None
    allow_training_use: bool | None = None


@router.get("/settings")
def get_settings_(user: User = Depends(current_user), db: Session = Depends(get_db)):
    if user.settings is None:
        user.settings = UserSettings()
        db.flush()
    return settings_out(user.settings)


@router.put("/settings")
def put_settings(body: SettingsIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    s = user.settings or UserSettings(user_id=user.id)
    if user.settings is None:
        user.settings = s
    for field in ("language", "strip_gps_on_upload", "strip_all_exif_on_upload", "cloud_ai_enabled", "allow_training_use"):
        v = getattr(body, field)
        if v is not None:
            setattr(s, field, v)
    if body.clear_retention:
        s.retention_days = None
        for img in db.scalars(select(Image).where(Image.user_id == user.id)).all():
            img.expires_at = None
    elif body.retention_days is not None:
        s.retention_days = body.retention_days
        # apply the new policy to existing photos too
        for img in db.scalars(select(Image).where(Image.user_id == user.id)).all():
            created = img.created_at if img.created_at.tzinfo else img.created_at.replace(tzinfo=UTC)
            img.expires_at = created + timedelta(days=body.retention_days)
    audit(db, user.id, "settings.update")
    return settings_out(s)


@router.get("/plans")
def plans(db: Session = Depends(get_db)):
    rows = db.scalars(select(Plan).order_by(Plan.sort)).all()
    return {
        "payments_enabled": False,
        "plans": [
            {
                "code": p.code,
                "name": p.name,
                "audience": p.audience,
                "monthly_analyses": p.monthly_analyses,
                "max_upload_mb": p.max_upload_mb,
                "cloud_ai": p.cloud_ai,
                "price_cents": p.price_cents,
                "currency": p.currency,
                "is_hypothesis": p.is_hypothesis,
            }
            for p in rows
        ],
    }


@router.get("/dashboard")
def dashboard(user: User = Depends(current_user), db: Session = Depends(get_db)):
    n_img = db.scalar(select(func.count()).select_from(Image).where(Image.user_id == user.id)) or 0
    n_ana = db.scalar(select(func.count()).select_from(Analysis).where(Analysis.user_id == user.id)) or 0
    n_ann = db.scalar(select(func.count()).select_from(AnnotationRow).where(AnnotationRow.user_id == user.id)) or 0
    storage_bytes = db.scalar(select(func.coalesce(func.sum(Image.size_bytes), 0)).where(Image.user_id == user.id)) or 0
    cost = db.scalar(select(func.coalesce(func.sum(Analysis.cost_usd), 0.0)).where(Analysis.user_id == user.id)) or 0.0
    avg_ms = db.scalar(select(func.avg(Analysis.duration_ms)).where(Analysis.user_id == user.id, Analysis.status == "done"))
    by_mode = dict(db.execute(select(Analysis.mode, func.count()).where(Analysis.user_id == user.id).group_by(Analysis.mode)).all())
    plan = db.get(Plan, user.plan_code)
    since = datetime.now(UTC) - timedelta(days=30)
    recent = db.scalar(select(func.count()).select_from(Analysis).where(Analysis.user_id == user.id, Analysis.created_at >= since)) or 0
    return {
        "images": n_img,
        "analyses": n_ana,
        "annotations": n_ann,
        "storage_bytes": int(storage_bytes),
        "cloud_cost_usd": round(float(cost), 4),
        "avg_analysis_ms": int(avg_ms) if avg_ms else None,
        "analyses_by_mode": by_mode,
        "analyses_last_30_days": recent,
        "plan": {"code": user.plan_code, "name": plan.name if plan else user.plan_code, "monthly_analyses": plan.monthly_analyses if plan else None},
        "monthly_usage": monthly_usage(db, user.id),
    }
