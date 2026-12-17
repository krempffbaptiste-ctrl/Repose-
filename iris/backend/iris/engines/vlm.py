"""Multimodal vision-language engine (Anthropic Claude), optional and server-side only.

- Disabled unless an API key is configured (IRIS_ANTHROPIC_API_KEY or ANTHROPIC_API_KEY)
  AND the user enabled cloud analysis in their privacy settings.
- Never faked: when unavailable, the engine reports why and produces nothing.
- Images are resized to the size the model processes, so returned pixel boxes map back
  exactly (see docs/MODELS.md, "coordinates").
"""

from __future__ import annotations

import base64
import json
import math
import os
from typing import Any

import cv2
import numpy as np

from ..config import get_settings
from ..schemas import Annotation, box_from_px
from .base import Engine, EngineContext, EngineOutput, EngineUnavailable

MAX_EDGE, MAX_TOKENS_VISUAL = 2576, 4784  # high-resolution tier (Claude 4.7 and later)

CATEGORIES = [
    "object", "material", "environment", "animal", "plant", "architecture", "furniture", "text", "logo",
    "product", "packaging", "defect", "anomaly", "landmark", "sport", "lighting", "composition", "other",
]  # fmt: skip

SYSTEM_PROMPT = """You are the vision analysis engine of IRIS VISION AI, a professional photo-analysis tool.
Rules you must always follow:
- Describe only what is actually visible in the image. Never invent a detail. If something cannot be
  seen or determined, say so explicitly and list it under "not_determinable".
- Never identify a real person (no names, no "looks like"), and never infer sensitive characteristics
  (ethnicity, religion, health, sexual orientation, political opinion, union membership, age, emotions
  presented as facts). People may be described only as "person" with visible posture/clothing/action.
- Locations and landmarks: give a possible identification only with a certainty level and the visual
  clues that support it; never present an uncertain location as certain.
- Buildings and structures: describe apparent visual anomalies only; never certify structural safety.
- Sport and posture: visual observations only; no medical or biomechanical diagnosis.
- Dimensions: only with a visible scale reference, and say which one.
- Bounding boxes are absolute pixel coordinates [x1, y1, x2, y2] in the image as you receive it
  (origin top-left). Use an empty list when an element cannot be localised precisely.
- "certainty" is your qualitative judgement (high / medium / low), not a probability.
- Measurements computed by IRIS's local algorithms may be provided as context; you can rely on them
  and you must not contradict them without a visible reason.
Answer in the user's language."""

MODE_INSTRUCTIONS = {
    "general": "General analysis: global scene description, main elements, materials, environment, spatial relations.",
    "recognition": "Recognition: objects, visible materials, animals and plants, environment, spatial relations between objects.",
    "photography": "Photography critique: light quality, composition, subject separation, colour harmony; give concrete, personalised improvement suggestions.",
    "architecture": "Architecture: architectural elements, apparent materials, furniture, interior spaces, perspective and geometry, apparent visual anomalies (cracks, stains, misalignments) without certifying safety.",
    "sport": "Sport: describe the gesture and visible posture technically (alignment, balance, joint positions), clearly separating observations from anything that would need an expert.",
    "business": "Business: shop window / advertising / packaging analysis, product recognition, logo visibility and placement, marketing composition, visual identity consistency. Do not guess brand names that are not legible.",
    "industry": "Industrial inspection: components, apparent defects, cleanliness, wear, misalignment; describe location and visual evidence of each finding. Include rest-cabin (RIPOSE) contexts when relevant: bedding cleanliness, surfaces, equipment state.",
    "text": "Text: describe document type and layout, tables, and any text the OCR may have missed; mark illegible characters as uncertain.",
    "explorer": "Explorer: possible landmark or notable public place, historical/cultural context only when the identification is well supported; flag uncertainty.",
    "science": "Scientific image: describe sample/regions of interest objectively, classify visually with explicit uncertainty, suggest reproducible measurements.",
}

ANALYSIS_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "required": ["scene_description", "elements", "observations", "suggestions", "not_determinable"],
    "properties": {
        "scene_description": {"type": "string"},
        "elements": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["label", "category", "description", "visual_evidence", "certainty", "bbox_px", "limitations"],
                "properties": {
                    "label": {"type": "string"},
                    "category": {"type": "string", "enum": CATEGORIES},
                    "description": {"type": "string"},
                    "visual_evidence": {"type": "string"},
                    "certainty": {"type": "string", "enum": ["high", "medium", "low"]},
                    "bbox_px": {"type": "array", "items": {"type": "number"}},
                    "limitations": {"type": "string"},
                },
            },
        },
        "observations": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["title", "detail", "certainty"],
                "properties": {
                    "title": {"type": "string"},
                    "detail": {"type": "string"},
                    "certainty": {"type": "string", "enum": ["high", "medium", "low"]},
                },
            },
        },
        "suggestions": {"type": "array", "items": {"type": "string"}},
        "not_determinable": {"type": "array", "items": {"type": "string"}},
    },
}

CHAT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "required": ["answer", "annotations", "not_visible"],
    "properties": {
        "answer": {"type": "string"},
        "annotations": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["type", "label", "description", "points_px"],
                "properties": {
                    "type": {"type": "string", "enum": ["box", "point", "arrow"]},
                    "label": {"type": "string"},
                    "description": {"type": "string"},
                    "points_px": {"type": "array", "items": {"type": "number"}},
                },
            },
        },
        "not_visible": {"type": "boolean"},
    },
}

TRANSLATE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "required": ["translations"],
    "properties": {
        "translations": {
            "type": "array",
            "items": {
                "type": "object",
                "additionalProperties": False,
                "required": ["index", "text"],
                "properties": {"index": {"type": "integer"}, "text": {"type": "string"}},
            },
        }
    },
}


def api_key() -> str:
    return get_settings().anthropic_api_key.strip() or os.environ.get("ANTHROPIC_API_KEY", "").strip()


def configured() -> bool:
    return bool(api_key())


def resized_size(width: int, height: int, max_edge: int = MAX_EDGE, max_tokens: int = MAX_TOKENS_VISUAL) -> tuple[int, int]:
    """Size the model resizes an image to (Anthropic vision-coordinates guide)."""

    def fits(w: int, h: int) -> bool:
        return (
            math.ceil(w / 28) * 28 <= max_edge
            and math.ceil(h / 28) * 28 <= max_edge
            and math.ceil(w / 28) * math.ceil(h / 28) <= max_tokens
        )

    if fits(width, height):
        return width, height
    if height > width:
        h, w = resized_size(height, width, max_edge, max_tokens)
        return w, h
    aspect = width / height
    lo, hi = 1, width
    while lo + 1 < hi:
        mid = (lo + hi) // 2
        if fits(mid, max(round(mid / aspect), 1)):
            lo = mid
        else:
            hi = mid
    return lo, max(round(lo / aspect), 1)


def encode_for_model(bgr: np.ndarray) -> tuple[str, int, int]:
    h, w = bgr.shape[:2]
    nw, nh = resized_size(w, h)
    img = cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_AREA) if (nw, nh) != (w, h) else bgr
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 90])
    if not ok:
        raise RuntimeError("encode failed")
    return base64.standard_b64encode(buf.tobytes()).decode(), nw, nh


def _client():
    import anthropic

    key = api_key()
    if not key:
        raise EngineUnavailable("No Anthropic API key configured (IRIS_ANTHROPIC_API_KEY)")
    return anthropic.Anthropic(api_key=key, max_retries=2, timeout=180)


def _cost(usage) -> float:
    s = get_settings()
    inp = (usage.input_tokens or 0) + (getattr(usage, "cache_read_input_tokens", 0) or 0)
    return inp / 1e6 * s.anthropic_input_usd_per_mtok + (usage.output_tokens or 0) / 1e6 * s.anthropic_output_usd_per_mtok


def call_structured(content: list[dict], schema: dict, max_tokens: int = 16000) -> tuple[dict, dict]:
    """One Messages API call with a JSON-schema constrained answer. Returns (parsed, meta)."""
    import anthropic

    s = get_settings()
    client = _client()
    try:
        resp = client.beta.messages.create(
            model=s.anthropic_model,
            max_tokens=max_tokens,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": content}],
            output_config={"effort": s.anthropic_effort, "format": {"type": "json_schema", "schema": schema}},
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
    except anthropic.AuthenticationError as e:
        raise EngineUnavailable("Anthropic API key rejected") from e
    except anthropic.RateLimitError as e:
        raise RuntimeError("Anthropic rate limit reached, retry later") from e
    except anthropic.APIStatusError as e:
        raise RuntimeError(f"Anthropic API error {e.status_code}") from e
    except anthropic.APIConnectionError as e:
        raise RuntimeError("Cannot reach the Anthropic API") from e
    meta = {
        "model": resp.model,
        "stop_reason": resp.stop_reason,
        "input_tokens": resp.usage.input_tokens,
        "output_tokens": resp.usage.output_tokens,
        "cost_usd": round(_cost(resp.usage), 6),
    }
    if resp.stop_reason == "refusal":
        raise RuntimeError("The model declined this request")
    if resp.stop_reason == "max_tokens":
        raise RuntimeError("Model output truncated (max_tokens)")
    text = "".join(b.text for b in resp.content if getattr(b, "type", "") == "text")
    try:
        return json.loads(text), meta
    except json.JSONDecodeError as e:
        raise RuntimeError("Model returned invalid JSON") from e


def local_context(previous: dict) -> str:
    """Compact, factual summary of local measurements given to the model as grounding."""
    parts = []
    ph = previous.get("photography")
    if ph:
        parts.append(
            "photography: exposure={} (median {}), sharpness={}, noise sigma={}, contrast={}, wb cast={}, placement={}".format(
                ph["exposure"]["verdict"], ph["exposure"]["median"], ph["sharpness"]["verdict"], ph["noise"]["sigma_8bit"],
                ph["contrast"]["verdict"], ",".join(ph["white_balance"]["cast"]), ph["composition"]["placement"],
            )
        )
        parts.append("dominant colours: " + ", ".join(f"{c['hex']} {c['share']:.0%}" for c in ph["colors"]))
    det = previous.get("detection")
    if det:
        parts.append("detector (YOLOX, COCO): " + det["summary"])
    ocr = previous.get("ocr")
    if ocr and ocr.get("full_text"):
        parts.append("OCR text (Tesseract): " + ocr["full_text"][:1500])
    pose = previous.get("pose")
    if pose and pose.get("people"):
        parts.append(f"pose: {pose['count']} people with estimated 2D joint angles")
    return "\n".join(parts)


class VlmEngine(Engine):
    id = "vlm"
    name = "Claude (Anthropic) — multimodal"
    task = "vision_language"
    kind = "cloud"
    license = "Commercial API (Anthropic terms)"
    description = "Scene understanding, materials, contextual explanations, localised elements, translation."

    @property
    def version(self) -> str:  # type: ignore[override]
        return get_settings().anthropic_model

    def available(self) -> tuple[bool, str]:
        return (True, "ok") if configured() else (False, "API key not configured")

    def run(self, ctx: EngineContext) -> EngineOutput:
        if not configured():
            raise EngineUnavailable("API key not configured")
        if not ctx.options.get("cloud_allowed"):
            raise EngineUnavailable("Cloud analysis disabled in the user's privacy settings")
        mode = ctx.options.get("mode", "general")
        b64, nw, nh = encode_for_model(ctx.image)
        lang_name = "French" if ctx.language == "fr" else "English"
        prompt = (
            f"Analysis mode: {MODE_INSTRUCTIONS.get(mode, MODE_INSTRUCTIONS['general'])}\n"
            f"Image size as you receive it: {nw}x{nh} pixels.\n"
            f"Local measurements:\n{local_context(ctx.previous) or '(none)'}\n"
            f"Write every text field in {lang_name}. Return at most 25 elements."
        )
        content = [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": b64}},
            {"type": "text", "text": prompt},
        ]
        data, meta = call_structured(content, ANALYSIS_SCHEMA)
        fr = ctx.language == "fr"
        anns = []
        for el in data.get("elements", [])[:25]:
            bb = el.get("bbox_px") or []
            if len(bb) != 4:
                continue
            x1, y1, x2, y2 = (float(v) for v in bb)
            x1, x2 = sorted((max(0, min(nw, x1)), max(0, min(nw, x2))))
            y1, y2 = sorted((max(0, min(nh, y1)), max(0, min(nh, y2))))
            if x2 - x1 < 2 or y2 - y1 < 2:
                continue
            anns.append(
                Annotation(
                    type="box",
                    points=box_from_px(x1, y1, x2, y2, nw, nh),
                    category=el.get("category", "other"),
                    title=el.get("label", "")[:200],
                    description=(el.get("description", "") + ("\n" + el["visual_evidence"] if el.get("visual_evidence") else ""))[:4000],
                    confidence=None,
                    confidence_kind="verbal",
                    method=f"{meta['model']} (vision-language), localisation approximative" if fr else f"{meta['model']} (vision-language), approximate localisation",
                    limitations=[x for x in [el.get("limitations", ""), ("Certitude : " if fr else "Certainty: ") + el.get("certainty", "")] if x],
                    layer="auto:vlm",
                    created_by="engine",
                    color="#3b82f6",
                    data={"certainty": el.get("certainty")},
                )
            )
        translation = None
        tgt = ctx.options.get("translate_to")
        ocr = ctx.previous.get("ocr")
        if tgt and ocr and ocr.get("lines"):
            translation, tmeta, t_anns = translate_lines(ocr["lines"], tgt, ctx.width, ctx.height, fr)
            meta["cost_usd"] = round(meta["cost_usd"] + tmeta["cost_usd"], 6)
            anns.extend(t_anns)
        return EngineOutput(
            results={**data, "model": meta["model"], "usage": meta, "image_size_sent": [nw, nh], "translation": translation},
            annotations=anns,
            cost_usd=meta["cost_usd"],
        )


def translate_lines(lines: list[dict], target: str, w: int, h: int, fr: bool):
    items = "\n".join(f"{i}\t{ln['text']}" for i, ln in enumerate(lines[:200]))
    content = [
        {
            "type": "text",
            "text": f"Translate each OCR line into the language with ISO code '{target}'. Keep numbers and proper nouns. "
            f"Lines are 'index<TAB>text'. If a line is garbage OCR, return it unchanged.\n\n{items}",
        }
    ]
    data, meta = call_structured(content, TRANSLATE_SCHEMA)
    out, anns = [], []
    by_idx = {t["index"]: t["text"] for t in data.get("translations", [])}
    for i, ln in enumerate(lines[:200]):
        tr = by_idx.get(i)
        if not tr:
            continue
        out.append({"index": i, "source": ln["text"], "text": tr})
        x1, y1, x2, y2 = ln["box"]
        anns.append(
            Annotation(
                type="callout",
                points=[(x1 / w, y1 / h)],
                category="translation",
                title=tr[:200],
                description=(f"Original : {ln['text']}" if fr else f"Original: {ln['text']}"),
                method=f"{meta['model']} translation of Tesseract OCR",
                limitations=["Les erreurs d'OCR se propagent à la traduction." if fr else "OCR errors propagate to the translation."],
                layer="auto:translation",
                created_by="engine",
                color="#34d399",
                data={"target": target, "box": [x1 / w, y1 / h, x2 / w, y2 / h]},
            )
        )
    return {"target": target, "lines": out}, meta, anns
