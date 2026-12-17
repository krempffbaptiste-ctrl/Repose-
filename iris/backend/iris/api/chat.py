from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import assistant
from ..db import Analysis, AnnotationRow, ChatMessage, User, get_db
from ..engines import vlm
from ..engines.base import EngineUnavailable
from ..imaging import decode_bgr
from ..storage import get_storage
from .deps import current_user, limit_user, owned_image

log = logging.getLogger("iris.chat")
router = APIRouter(prefix="/api/images/{image_id}/chat", tags=["assistant"])


class AskIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    region: list[float] | None = None  # normalized [x1, y1, x2, y2]
    add_annotations: bool = True

    @field_validator("region")
    @classmethod
    def _region(cls, v):
        if v is None:
            return v
        if len(v) != 4 or any(not (0 <= x <= 1) for x in v):
            raise ValueError("region must be 4 normalized numbers")
        return v


def msg_out(m: ChatMessage) -> dict:
    return {"id": m.id, "role": m.role, "content": m.content, "region": m.region, "meta": m.meta, "created_at": m.created_at.isoformat()}


@router.get("")
def history(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    msgs = db.scalars(select(ChatMessage).where(ChatMessage.image_id == image_id, ChatMessage.user_id == user.id).order_by(ChatMessage.created_at)).all()
    return {"messages": [msg_out(m) for m in msgs], "cloud_available": vlm.configured(), "cloud_enabled": bool(user.settings and user.settings.cloud_ai_enabled)}


@router.delete("")
def clear(image_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    owned_image(image_id, user, db)
    for m in db.scalars(select(ChatMessage).where(ChatMessage.image_id == image_id, ChatMessage.user_id == user.id)).all():
        db.delete(m)
    return {"ok": True}


@router.post("")
def ask(image_id: str, body: AskIn, user: User = Depends(limit_user("chat", "rate_chat_per_min")), db: Session = Depends(get_db)):
    img = owned_image(image_id, user, db)
    lang = user.settings.language if user.settings else "fr"
    cloud = vlm.configured() and bool(user.settings and user.settings.cloud_ai_enabled)
    latest = db.scalars(
        select(Analysis).where(Analysis.image_id == image_id, Analysis.user_id == user.id, Analysis.status == "done").order_by(Analysis.created_at.desc())
    ).first()
    results = latest.results if latest else {}
    hist = [
        {"role": m.role, "content": m.content}
        for m in db.scalars(select(ChatMessage).where(ChatMessage.image_id == image_id, ChatMessage.user_id == user.id).order_by(ChatMessage.created_at)).all()
    ]
    image = decode_bgr(get_storage().get(img.display_key))
    user_msg = ChatMessage(user_id=user.id, image_id=image_id, role="user", content=body.question, region=body.region)
    db.add(user_msg)
    db.flush()
    try:
        if cloud:
            out = assistant.cloud_answer(image, body.question, body.region, hist, results, lang)
        else:
            out = assistant.local_answer(image, body.question, body.region, results, lang)
    except EngineUnavailable as e:
        out = assistant.local_answer(image, body.question, body.region, results, lang)
        out["meta"] = {"fallback_reason": str(e)}
    except RuntimeError as e:
        log.warning("assistant error: %s", e)
        raise HTTPException(502, detail={"code": "assistant_error", "message": str(e)}) from e
    added = []
    if body.add_annotations:
        for a in out["annotations"]:
            a.data = {**a.data, "chat_message_id": user_msg.id}
            payload = a.model_dump(mode="json")
            db.add(AnnotationRow(id=a.id, user_id=user.id, image_id=image_id, payload=payload))
            added.append(payload)
    meta = {**out.get("meta", {}), "engine": out["engine"], "annotations_added": len(added), "intent": out.get("intent")}
    reply = ChatMessage(user_id=user.id, image_id=image_id, role="assistant", content=out["answer"], meta=meta)
    db.add(reply)
    db.flush()
    return {"question": msg_out(user_msg), "answer": msg_out(reply), "annotations": added}
