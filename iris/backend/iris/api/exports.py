from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import Analysis, Asset, User, get_db
from ..render import render
from ..report import build_report
from ..storage import get_storage
from .annotations import load_annotations
from .deps import audit, current_user, owned_image
from .images import image_out

router = APIRouter(prefix="/api/images/{image_id}/export", tags=["exports"])


def _asset_loader(db: Session, user_id: str, image_id: str):
    storage = get_storage()

    def load(asset_id: str) -> bytes | None:
        a = db.get(Asset, asset_id)
        if a is None or a.user_id != user_id or a.image_id != image_id:
            return None
        return storage.get(a.storage_key)

    return load


def _hidden(categories: str) -> set[str]:
    return {c for c in categories.split(",") if c} if categories else set()


@router.get("/png")
def export_png(
    image_id: str,
    hidden_categories: str = Query("", max_length=1000),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    img = owned_image(image_id, user, db)
    png = render(
        get_storage().get(img.display_key),
        load_annotations(db, image_id, user.id),
        load_asset=_asset_loader(db, user.id, image_id),
        calibration=img.calibration,
        hidden_categories=_hidden(hidden_categories),
    )
    audit(db, user.id, "export.png", image_id)
    return Response(png, media_type="image/png", headers={"Content-Disposition": f'attachment; filename="iris-{image_id}.png"'})


@router.get("/json")
def export_json(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    img = owned_image(image_id, user, db)
    analyses = db.scalars(select(Analysis).where(Analysis.image_id == image_id, Analysis.user_id == user.id).order_by(Analysis.created_at)).all()
    body = {
        "format": "iris-vision-annotations",
        "version": 1,
        "exported_at": datetime.now(UTC).isoformat(),
        "coordinate_system": "normalized [0,1] relative to the display image (EXIF orientation applied); origin top-left",
        "image": {k: v for k, v in image_out(img).items() if k != "urls"},
        "annotations": [a.model_dump(mode="json") for a in load_annotations(db, image_id, user.id)],
        "analyses": [
            {"id": a.id, "mode": a.mode, "status": a.status, "created_at": a.created_at.isoformat(), "progress": a.progress, "results": a.results}
            for a in analyses
        ],
    }
    audit(db, user.id, "export.json", image_id)
    import json

    return Response(
        json.dumps(body, ensure_ascii=False, indent=1),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="iris-{image_id}.json"'},
    )


@router.get("/report")
def export_report(
    image_id: str,
    analysis_id: str | None = Query(None, max_length=32),
    download: bool = Query(False),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    img = owned_image(image_id, user, db)
    if analysis_id:
        a = db.get(Analysis, analysis_id)
        if a is None or a.user_id != user.id or a.image_id != image_id:
            raise HTTPException(404, detail={"code": "not_found"})
    else:
        a = db.scalars(select(Analysis).where(Analysis.image_id == image_id, Analysis.user_id == user.id).order_by(Analysis.created_at.desc())).first()
    anns = load_annotations(db, image_id, user.id)
    png = render(get_storage().get(img.display_key), anns, load_asset=_asset_loader(db, user.id, image_id), calibration=img.calibration)
    html = build_report(
        lang=user.settings.language if user.settings else "fr",
        image=image_out(img),
        analysis=None if a is None else {"mode": a.mode, "progress": a.progress, "results": a.results},
        annotations=[x for x in anns if x.visible],
        rendered_png=png,
    )
    audit(db, user.id, "export.report", image_id)
    headers = {"Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'"}
    if download:
        headers["Content-Disposition"] = f'attachment; filename="iris-report-{image_id}.html"'
    return Response(html, media_type="text/html; charset=utf-8", headers=headers)
