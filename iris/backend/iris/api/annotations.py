from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import AnnotationRow, User, get_db
from ..schemas import Annotation, AnnotationPatch
from .deps import current_user, owned_image

router = APIRouter(prefix="/api/images/{image_id}/annotations", tags=["annotations"])


def rows_for(db: Session, image_id: str, user_id: str) -> list[AnnotationRow]:
    return list(
        db.scalars(
            select(AnnotationRow)
            .where(AnnotationRow.image_id == image_id, AnnotationRow.user_id == user_id)
            .order_by(AnnotationRow.created_at)
        ).all()
    )


def load_annotations(db: Session, image_id: str, user_id: str) -> list[Annotation]:
    return [Annotation.model_validate(r.payload) for r in rows_for(db, image_id, user_id)]


@router.get("")
def list_annotations(image_id: str, layer: str | None = Query(None, max_length=60), user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    anns = [{**r.payload, "analysis_id": r.analysis_id} for r in rows_for(db, image_id, user.id)]
    if layer:
        anns = [a for a in anns if a.get("layer") == layer]
    return {"annotations": anns}


@router.post("")
def create_annotation(image_id: str, body: Annotation, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    if db.get(AnnotationRow, body.id) is not None:
        raise HTTPException(409, detail={"code": "duplicate_id"})
    if body.created_by == "engine":  # clients cannot impersonate an engine
        body.created_by = "user"
    payload = body.model_dump(mode="json")
    db.add(AnnotationRow(id=body.id, user_id=user.id, image_id=image_id, payload=payload))
    return payload


@router.patch("/{annotation_id}")
def patch_annotation(image_id: str, annotation_id: str, body: AnnotationPatch, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    row = db.get(AnnotationRow, annotation_id)
    if row is None or row.user_id != user.id or row.image_id != image_id:
        raise HTTPException(404, detail={"code": "not_found"})
    merged = {**row.payload, **{k: v for k, v in body.model_dump(exclude_unset=True).items()}}
    if body.data is not None:
        merged["data"] = {**row.payload.get("data", {}), **body.data}
    try:
        ann = Annotation.model_validate(merged)
    except ValidationError as e:
        raise HTTPException(422, detail={"code": "invalid_annotation", "errors": e.errors(include_url=False, include_context=False, include_input=False)[:5]}) from e
    if body.points is not None or body.title is not None or body.description is not None:
        ann.data = {**ann.data, "edited_by_user": True}
    row.payload = ann.model_dump(mode="json")
    return row.payload


@router.delete("/{annotation_id}")
def delete_annotation(image_id: str, annotation_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    row = db.get(AnnotationRow, annotation_id)
    if row is None or row.user_id != user.id or row.image_id != image_id:
        raise HTTPException(404, detail={"code": "not_found"})
    db.delete(row)
    return {"ok": True}


class BulkDelete(BaseModel):
    layer: str | None = Field(default=None, max_length=60)
    category: str | None = Field(default=None, max_length=40)
    all: bool = False


@router.post("/bulk-delete")
def bulk_delete(image_id: str, body: BulkDelete, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    if not (body.layer or body.category or body.all):
        raise HTTPException(422, detail={"code": "no_filter"})
    n = 0
    for row in rows_for(db, image_id, user.id):
        p = row.payload
        if body.all or (body.layer and p.get("layer") == body.layer) or (body.category and p.get("category") == body.category):
            db.delete(row)
            n += 1
    return {"deleted": n}


class ImportIn(BaseModel):
    annotations: list[dict] = Field(max_length=5000)


@router.post("/import")
def import_annotations(image_id: str, body: ImportIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Import an IRIS JSON export (annotations get new ids, origin kept in data)."""
    owned_image(image_id, user, db)
    ok, errors = 0, 0
    for raw in body.annotations:
        try:
            raw = {k: v for k, v in raw.items() if k not in ("id", "analysis_id")}
            ann = Annotation.model_validate(raw)
        except ValidationError:
            errors += 1
            continue
        ann.data = {**ann.data, "imported": True}
        db.add(AnnotationRow(id=ann.id, user_id=user.id, image_id=image_id, payload=ann.model_dump(mode="json")))
        ok += 1
    return {"imported": ok, "rejected": errors}
