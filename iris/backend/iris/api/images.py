from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import Analysis, AnnotationRow, Asset, Image, Plan, User, get_db
from ..imaging import ImageValidationError, cosine, ingest, remove_metadata
from ..storage import LocalStorage, get_storage
from .deps import audit, current_user, limit_user, owned_image

router = APIRouter(prefix="/api/images", tags=["images"])


def image_out(img: Image, db: Session | None = None) -> dict:
    out = {
        "id": img.id,
        "filename": img.filename,
        "mime": img.mime,
        "width": img.width,
        "height": img.height,
        "size_bytes": img.size_bytes,
        "has_gps": img.has_gps,
        "exif": img.exif,
        "project": img.project,
        "calibration": img.calibration,
        "created_at": img.created_at.isoformat(),
        "expires_at": img.expires_at.isoformat() if img.expires_at else None,
        "urls": {
            "display": f"/api/images/{img.id}/file?variant=display",
            "thumb": f"/api/images/{img.id}/file?variant=thumb",
            "original": f"/api/images/{img.id}/file?variant=original",
        },
    }
    if db is not None:
        out["analysis_count"] = db.scalar(select(func.count()).select_from(Analysis).where(Analysis.image_id == img.id)) or 0
        out["annotation_count"] = db.scalar(select(func.count()).select_from(AnnotationRow).where(AnnotationRow.image_id == img.id)) or 0
    return out


def delete_image_files(db: Session, img: Image, storage: LocalStorage) -> None:
    for a in db.scalars(select(Asset).where(Asset.image_id == img.id)).all():
        storage.delete(a.storage_key)
    for k in {img.original_key, img.display_key, img.thumb_key}:
        storage.delete(k)
    db.delete(img)


@router.post("")
async def upload(
    files: list[UploadFile] = File(...),
    project: str = Query("", max_length=80),
    user: User = Depends(limit_user("upload", "rate_upload_per_min")),
    db: Session = Depends(get_db),
):
    s = get_settings()
    plan = db.get(Plan, user.plan_code)
    max_mb = min(s.max_upload_mb, plan.max_upload_mb if plan else s.max_upload_mb)
    prefs = user.settings
    storage = get_storage()
    created, errors = [], []
    if len(files) > 20:
        raise HTTPException(400, detail={"code": "too_many_files"})
    for f in files:
        data = await f.read(max_mb * 1024 * 1024 + 1)
        name = (f.filename or "image").replace("\\", "/").split("/")[-1][:255] or "image"
        try:
            ing = ingest(
                data,
                max_bytes=max_mb * 1024 * 1024,
                max_pixels=s.max_image_pixels,
                strip_gps=prefs.strip_gps_on_upload if prefs else True,
                strip_all=prefs.strip_all_exif_on_upload if prefs else False,
            )
        except ImageValidationError as e:
            errors.append({"filename": name, "code": e.code, "message": str(e)})
            continue
        ext = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}[ing.mime]
        okey = storage.new_key(user.id, ext)
        dkey = storage.new_key(user.id, ing.display_ext)
        tkey = storage.new_key(user.id, "jpg")
        storage.put(okey, ing.original_bytes)
        storage.put(dkey, ing.display_bytes)
        storage.put(tkey, ing.thumb_bytes)
        expires = None
        if prefs and prefs.retention_days:
            expires = datetime.now(UTC) + timedelta(days=prefs.retention_days)
        img = Image(
            user_id=user.id,
            filename=name,
            mime=ing.mime,
            width=ing.width,
            height=ing.height,
            size_bytes=len(ing.original_bytes),
            sha256=ing.sha256,
            original_key=okey,
            display_key=dkey,
            thumb_key=tkey,
            exif=ing.exif,
            has_gps=ing.has_gps,
            descriptor=ing.descriptor,
            project=project.strip(),
            expires_at=expires,
        )
        db.add(img)
        db.flush()
        created.append(image_out(img))
    audit(db, user.id, "image.upload", f"{len(created)} ok, {len(errors)} rejected")
    return {"images": created, "errors": errors}


@router.get("")
def list_images(
    q: str = Query("", max_length=100),
    project: str | None = Query(None, max_length=80),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    stmt = select(Image).where(Image.user_id == user.id).order_by(Image.created_at.desc())
    if q:
        stmt = stmt.where(Image.filename.ilike(f"%{q.replace('%', '').replace('_', '')}%"))
    if project is not None:
        stmt = stmt.where(Image.project == project)
    imgs = db.scalars(stmt.limit(500)).all()
    projects = sorted({p for (p,) in db.execute(select(Image.project).where(Image.user_id == user.id)).all() if p})
    return {"images": [image_out(i, db) for i in imgs], "projects": projects}


@router.get("/{image_id}")
def get_image(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return image_out(owned_image(image_id, user, db), db)


@router.get("/{image_id}/file")
def get_file(
    image_id: str,
    variant: str = Query("display", pattern="^(display|thumb|original)$"),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    img = owned_image(image_id, user, db)
    key = {"display": img.display_key, "thumb": img.thumb_key, "original": img.original_key}[variant]
    media = "image/jpeg" if key.endswith(".jpg") else "image/png" if key.endswith(".png") else img.mime
    headers = {"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"}
    if variant == "original":
        headers["Content-Disposition"] = f'attachment; filename="iris-original-{img.id}.{key.rsplit(".", 1)[-1]}"'
    return Response(get_storage().get(key), media_type=media, headers=headers)


@router.get("/{image_id}/assets/{asset_id}")
def get_asset(image_id: str, asset_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    a = db.get(Asset, asset_id)
    if a is None or a.user_id != user.id or a.image_id != image_id:
        raise HTTPException(404, detail={"code": "not_found"})
    return Response(get_storage().get(a.storage_key), media_type="image/png", headers={"Cache-Control": "private, max-age=86400"})


class ImagePatch(BaseModel):
    project: str | None = Field(default=None, max_length=80)
    filename: str | None = Field(default=None, min_length=1, max_length=255)
    calibration: dict | None = None
    clear_calibration: bool = False


@router.patch("/{image_id}")
def patch_image(image_id: str, body: ImagePatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    img = owned_image(image_id, user, db)
    if body.project is not None:
        img.project = body.project.strip()
    if body.filename is not None:
        img.filename = body.filename.strip()
    if body.clear_calibration:
        img.calibration = None
    elif body.calibration is not None:
        try:
            ppu = float(body.calibration["px_per_unit"])
            unit = str(body.calibration["unit"])[:12]
            ref = float(body.calibration.get("reference_length", 0))
        except (KeyError, TypeError, ValueError) as e:
            raise HTTPException(422, detail={"code": "invalid_calibration"}) from e
        if not (0 < ppu < 1e7) or not unit.strip():
            raise HTTPException(422, detail={"code": "invalid_calibration"})
        img.calibration = {"px_per_unit": ppu, "unit": unit.strip(), "reference_length": ref, "method": "user reference segment"}
    return image_out(img, db)


class StripIn(BaseModel):
    scope: str = Field(pattern="^(gps|all)$")


@router.post("/{image_id}/strip-metadata")
def strip_metadata(image_id: str, body: StripIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Remove GPS or all metadata from the stored original (pixels unchanged for JPEG)."""
    img = owned_image(image_id, user, db)
    storage = get_storage()
    fmt = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}[img.mime]
    new = remove_metadata(storage.get(img.original_key), fmt, gps_only=body.scope == "gps")
    storage.put(img.original_key, new)
    img.size_bytes = len(new)
    if body.scope == "gps":
        img.exif = {k: v for k, v in img.exif.items() if k != "gps"}
    else:
        img.exif = {k: v for k, v in img.exif.items() if k == "orientation"}
    img.has_gps = False
    audit(db, user.id, f"image.strip_{body.scope}", img.id)
    return image_out(img, db)


@router.delete("/{image_id}")
def delete_image(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    img = owned_image(image_id, user, db)
    delete_image_files(db, img, get_storage())
    audit(db, user.id, "image.delete", image_id)
    return {"ok": True}


@router.get("/{image_id}/similar")
def similar(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Visually similar images in the user's library (classical colour/texture descriptor)."""
    img = owned_image(image_id, user, db)
    if not img.descriptor:
        return {"results": [], "method": "none"}
    others = db.scalars(select(Image).where(Image.user_id == user.id, Image.id != img.id)).all()
    scored = sorted(
        ({"image": image_out(o), "score": round(cosine(img.descriptor, o.descriptor), 4)} for o in others if o.descriptor),
        key=lambda d: -d["score"],
    )
    return {"results": scored[:12], "method": "HSV histogram + gradient orientations, cosine similarity (not semantic)"}
