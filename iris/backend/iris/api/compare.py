from __future__ import annotations

import cv2
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import Asset, User, get_db
from ..engines import photography as ph
from ..engines.change import compare
from ..imaging import decode_bgr, encode_png_rgba, heatmap_rgba, working_copy
from ..storage import get_storage
from .deps import limit_user, owned_image

router = APIRouter(prefix="/api/compare", tags=["compare"])


class CompareIn(BaseModel):
    a: str = Field(max_length=32)
    b: str = Field(max_length=32)
    sensitivity: float = Field(default=0.5, ge=0, le=1)


def quick_metrics(bgr, lang: str) -> dict:
    work, _ = working_copy(bgr, get_settings().analysis_max_side)
    y = cv2.cvtColor(work, cv2.COLOR_BGR2GRAY)
    sharp, _ = ph.sharpness_metrics(work)
    comp, _ = ph.composition_metrics(work)
    return {
        "exposure": ph.exposure_metrics(y),
        "contrast": ph.contrast_metrics(y),
        "saturation": ph.saturation_metrics(work),
        "white_balance": ph.white_balance_metrics(work),
        "sharpness": sharp,
        "noise": ph.noise_sigma(bgr),
        "composition": comp,
        "colors": ph.dominant_colors(work, lang=lang),
    }


@router.post("")
def compare_images(body: CompareIn, user: User = Depends(limit_user("analysis", "rate_analysis_per_min")), db: Session = Depends(get_db)):
    if body.a == body.b:
        raise HTTPException(422, detail={"code": "same_image"})
    ia, ib = owned_image(body.a, user, db), owned_image(body.b, user, db)
    storage = get_storage()
    a, b = decode_bgr(storage.get(ia.display_key)), decode_bgr(storage.get(ib.display_key))
    lang = user.settings.language if user.settings else "fr"
    diff = compare(a, b, body.sensitivity)
    dm = diff.pop("dissimilarity_map")
    key = storage.new_key(user.id, "png")
    storage.put(key, encode_png_rgba(heatmap_rgba((dm * 3).clip(0, 1), dm.shape[1], dm.shape[0])))
    asset = Asset(user_id=user.id, image_id=ia.id, kind="compare_map", storage_key=key)
    db.add(asset)
    db.flush()
    regions = [
        {**r, "box_norm": [r["box"][0] / ia.width, r["box"][1] / ia.height, r["box"][2] / ia.width, r["box"][3] / ia.height]}
        for r in diff["regions"]
    ]
    same_scene = diff["registration"]["method"] == "orb_homography"
    return {
        "a": {"id": ia.id, "filename": ia.filename, "metrics": quick_metrics(a, lang)},
        "b": {"id": ib.id, "filename": ib.filename, "metrics": quick_metrics(b, lang)},
        "difference": {
            "global_ssim": round(diff["global_ssim"], 4),
            "changed_fraction": round(diff["changed_fraction"], 5),
            "regions": regions,
            "registration": diff["registration"],
            "same_scene_likely": same_scene,
            "map_url": f"/api/images/{ia.id}/assets/{asset.id}",
            "note": None
            if same_scene
            else (
                "Images non recalées (scènes probablement différentes) : la carte des différences n'est pas interprétable."
                if lang == "fr"
                else "Images could not be registered (probably different scenes): the difference map is not meaningful."
            ),
        },
    }
