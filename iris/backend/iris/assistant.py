"""Visual assistant: answers questions about the whole image or a selected region.

Two back-ends, clearly labelled in every answer:
- "cloud": Claude (multimodal) when configured and allowed by the user; may add annotations.
- "local": deterministic answers computed from pixel measurements (no language model). It only
  answers questions it can ground in a measurement, and says so otherwise.
"""

from __future__ import annotations

import re
import unicodedata

import numpy as np

from .engines import photography as ph
from .engines import vlm
from .engines.detection import COCO_EN, COCO_FR, detect
from .engines.ocr import group_lines, run_tesseract
from .schemas import Annotation, box_from_px


def _norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.lower())
    return "".join(c for c in s if not unicodedata.combining(c))


INTENTS = [
    ("colors", r"couleur|colou?r|teinte dominante|palette"),
    ("white_balance", r"balance des blancs|white balance|dominante|colou?r cast|temperature"),
    ("sharpness", r"\bnet|flou|nettete|sharp|blur|focus|mise au point"),
    ("noise", r"bruit|noise|grain"),
    ("exposure", r"expos|lumin|bright|sombre|clair|dark|surex|sous-ex|histogram"),
    ("composition", r"compos|cadr|tiers|thirds|frame|framing|equilibre|balance visuelle"),
    ("text", r"texte|text|lire|read|ecrit|written|ocr"),
    ("objects", r"objet|object|qu.est.ce|what is|what's|c.est quoi|detect|identifi|reconna|animal|personne|person"),
]


def detect_intent(question: str) -> str | None:
    q = _norm(question)
    for name, pat in INTENTS:
        if re.search(pat, q):
            return name
    return None


def _crop(img: np.ndarray, region: list[float] | None) -> tuple[np.ndarray, tuple[int, int]]:
    if not region:
        return img, (0, 0)
    h, w = img.shape[:2]
    x1, y1, x2, y2 = region
    a, b = int(max(0, min(x1, x2)) * w), int(max(0, min(y1, y2)) * h)
    c, d = int(min(1, max(x1, x2)) * w), int(min(1, max(y1, y2)) * h)
    if c - a < 8 or d - b < 8:
        return img, (0, 0)
    return img[b:d, a:c], (a, b)


def local_answer(image: np.ndarray, question: str, region: list[float] | None, results: dict, lang: str) -> dict:
    fr = lang == "fr"
    intent = detect_intent(question)
    crop, (ox, oy) = _crop(image, region)
    where = (" dans la zone sélectionnée" if fr else " in the selected region") if region else ""
    anns: list[Annotation] = []
    if intent == "colors":
        cols = ph.dominant_colors(crop, lang=lang)
        lst = ", ".join(f"{c['name']} {c['hex']} ({c['share']:.0%})" for c in cols)
        ans = (f"Couleurs dominantes{where} (k-means en Lab) : {lst}." if fr else f"Dominant colours{where} (k-means in Lab): {lst}.")
    elif intent == "white_balance":
        wb = ph.white_balance_metrics(crop)
        ans = (
            f"Balance des blancs estimée{where} : {', '.join(wb['cast'])} (a={wb['neutral_a']}, b={wb['neutral_b']}, méthode : {wb['method']}). "
            "Une valeur b positive indique une dominante chaude, négative une dominante froide."
            if fr
            else f"Estimated white balance{where}: {', '.join(wb['cast'])} (a={wb['neutral_a']}, b={wb['neutral_b']}, method: {wb['method']}). "
            "Positive b means a warm cast, negative a cool cast."
        )
    elif intent == "sharpness":
        s, _ = ph.sharpness_metrics(crop)
        n = ph.noise_sigma(crop)
        ans = (
            f"Netteté{where} : {s['verdict']} (Tenengrad p90 = {s['tenengrad_p90']}, seuils flou < {ph.THRESHOLDS['sharp_p90_tenengrad_blurry']}, "
            f"doux < {ph.THRESHOLDS['sharp_p90_tenengrad_soft']}). Profondeur de champ apparente : {s['apparent_depth_of_field']}. "
            f"Bruit σ ≈ {n['sigma_8bit']}. Un manque de netteté vient généralement d'une mise au point décalée, d'une vitesse trop lente "
            "(bougé ou sujet en mouvement) ou d'une ouverture trop grande ; vérifiez les données EXIF dans l'onglet Métadonnées."
            if fr
            else f"Sharpness{where}: {s['verdict']} (Tenengrad p90 = {s['tenengrad_p90']}, thresholds blurry < {ph.THRESHOLDS['sharp_p90_tenengrad_blurry']}, "
            f"soft < {ph.THRESHOLDS['sharp_p90_tenengrad_soft']}). Apparent depth of field: {s['apparent_depth_of_field']}. Noise σ ≈ {n['sigma_8bit']}. "
            "Lack of sharpness usually comes from missed focus, a slow shutter (shake or subject motion) or a very wide aperture; check EXIF in the Metadata tab."
        )
    elif intent == "noise":
        n = ph.noise_sigma(crop)
        ans = (f"Bruit estimé{where} : σ ≈ {n['sigma_8bit']} niveaux sur 255 ({n['verdict']}, {n['method']})." if fr else f"Estimated noise{where}: σ ≈ {n['sigma_8bit']} levels out of 255 ({n['verdict']}, {n['method']}).")
    elif intent == "exposure":
        import cv2

        y = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        e = ph.exposure_metrics(y)
        ans = (
            f"Exposition{where} : {e['verdict']} — médiane {e['median']}/255, hautes lumières écrêtées {e['clipped_highlights_pct']} %, "
            f"ombres bouchées {e['crushed_shadows_pct']} %, écart estimé {e['ev_offset_estimate']:+.2f} IL par rapport au gris moyen (heuristique)."
            if fr
            else f"Exposure{where}: {e['verdict']} — median {e['median']}/255, clipped highlights {e['clipped_highlights_pct']}%, "
            f"crushed shadows {e['crushed_shadows_pct']}%, estimated offset {e['ev_offset_estimate']:+.2f} EV from mid-grey (heuristic)."
        )
    elif intent == "composition":
        c, _ = ph.composition_metrics(image)
        recs = [r["text"] for r in (results.get("photography") or {}).get("recommendations", []) if r["id"] in ("composition", "horizon", "keystone")]
        ans = (
            f"Le centre d'intérêt visuel estimé est en ({c['subject_centroid']['x']:.2f}, {c['subject_centroid']['y']:.2f}) ; "
            f"placement : {c['placement']}, score des tiers {c['rule_of_thirds_score']}, équilibre gauche/droite {c['balance_left_right']:+.2f}. "
            + (" ".join(recs) if recs else "Pour améliorer : rapprochez le sujet d'un point fort, simplifiez l'arrière-plan et vérifiez l'horizon.")
            if fr
            else f"The estimated visual centre of interest is at ({c['subject_centroid']['x']:.2f}, {c['subject_centroid']['y']:.2f}); "
            f"placement: {c['placement']}, thirds score {c['rule_of_thirds_score']}, left/right balance {c['balance_left_right']:+.2f}. "
            + (" ".join(recs) if recs else "To improve: move the subject towards a power point, simplify the background and check the horizon.")
        )
    elif intent == "text":
        words = run_tesseract(crop, "fra+eng")
        lines = group_lines(words)
        txt = "\n".join(ln["text"] for ln in lines)
        ans = (f"Texte lu{where} (Tesseract) :\n{txt}" if txt else f"Aucun texte lisible détecté{where}.") if fr else (
            f"Text read{where} (Tesseract):\n{txt}" if txt else f"No readable text detected{where}."
        )
    elif intent == "objects":
        names = COCO_FR if fr else COCO_EN
        dets = detect(crop, conf=0.3)
        if dets:
            parts = [f"{names[d['cls']]} ({d['score']:.0%})" for d in dets[:10]]
            ans = (
                f"Le détecteur YOLOX (80 classes COCO) voit{where} : {', '.join(parts)}. Les pourcentages sont des scores du détecteur, pas des probabilités calibrées."
                if fr
                else f"The YOLOX detector (80 COCO classes) sees{where}: {', '.join(parts)}. Percentages are detector scores, not calibrated probabilities."
            )
            h, w = image.shape[:2]
            for d in dets[:10]:
                x1, y1, x2, y2 = d["box"]
                anns.append(
                    Annotation(
                        type="box",
                        points=box_from_px(x1 + ox, y1 + oy, x2 + ox, y2 + oy, w, h),
                        category="assistant",
                        title=names[d["cls"]],
                        confidence=round(d["score"], 4),
                        confidence_kind="model_score",
                        method="YOLOX-S via assistant (local)",
                        layer="assistant",
                        created_by="assistant",
                    )
                )
        else:
            ans = (
                f"Aucun objet parmi les 80 classes COCO n'est détecté{where}. Le mode local ne peut pas identifier d'autres objets ; activez l'analyse IA cloud dans les paramètres pour une compréhension plus large."
                if fr
                else f"No object among the 80 COCO classes is detected{where}. Local mode cannot identify other objects; enable cloud AI analysis in settings for broader understanding."
            )
    else:
        ans = (
            "Je fonctionne en mode local (sans modèle de langage) et je ne peux répondre qu'à partir de mesures : couleurs, balance des blancs, "
            "netteté, bruit, exposition, composition, texte (OCR) et objets (80 classes COCO). Reformulez votre question sur l'un de ces sujets, "
            "ou configurez une clé API et activez l'IA cloud dans les paramètres pour des réponses libres."
            if fr
            else "I am running in local mode (no language model) and can only answer from measurements: colours, white balance, sharpness, noise, "
            "exposure, composition, text (OCR) and objects (80 COCO classes). Rephrase your question on one of these topics, or configure an API key "
            "and enable cloud AI in settings for open-ended answers."
        )
    return {"answer": ans, "annotations": anns, "engine": "local", "intent": intent, "meta": {}}


def cloud_answer(image: np.ndarray, question: str, region: list[float] | None, history: list[dict], results: dict, lang: str) -> dict:
    b64, nw, nh = vlm.encode_for_model(image)
    content: list[dict] = [{"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": b64}}]
    region_txt = ""
    if region:
        x1, y1, x2, y2 = region
        region_txt = f"The user selected the region [{x1 * nw:.0f}, {y1 * nh:.0f}, {x2 * nw:.0f}, {y2 * nh:.0f}] (pixels in the first image). "
        crop, _ = _crop(image, region)
        cb64, _, _ = vlm.encode_for_model(crop)
        content.append({"type": "text", "text": "Zoomed crop of the selected region:"})
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": cb64}})
    hist = "\n".join(f"{m['role']}: {m['content'][:800]}" for m in history[-10:])
    lang_name = "French" if lang == "fr" else "English"
    content.append(
        {
            "type": "text",
            "text": (
                f"First image size: {nw}x{nh} pixels. {region_txt}\n"
                f"Local measurements:\n{vlm.local_context(results) or '(none)'}\n"
                f"Conversation so far:\n{hist or '(none)'}\n\n"
                f"User question: {question}\n\n"
                f"Answer in {lang_name}. If the answer is not visible in the image, say so and set not_visible=true. "
                "Add annotations only when they help locate what you describe; points_px is [x1,y1,x2,y2] for box and arrow "
                "(arrow from tail to head), [x,y] for point, in pixels of the first image."
            ),
        }
    )
    data, meta = vlm.call_structured(content, vlm.CHAT_SCHEMA, max_tokens=8000)
    anns = []
    for a in data.get("annotations", [])[:15]:
        p = [float(v) for v in a.get("points_px", [])]
        try:
            if a["type"] in ("box", "arrow") and len(p) == 4:
                pts = [(p[0] / nw, p[1] / nh), (p[2] / nw, p[3] / nh)]
            elif a["type"] == "point" and len(p) == 2:
                pts = [(p[0] / nw, p[1] / nh)]
            else:
                continue
            anns.append(
                Annotation(
                    type=a["type"],
                    points=pts,
                    category="assistant",
                    title=a.get("label", "")[:200],
                    description=a.get("description", "")[:4000],
                    confidence_kind="verbal",
                    method=f"{meta['model']} (assistant), localisation approximative" if lang == "fr" else f"{meta['model']} (assistant), approximate localisation",
                    layer="assistant",
                    created_by="assistant",
                    color="#3b82f6",
                )
            )
        except ValueError:
            continue
    return {"answer": data.get("answer", ""), "annotations": anns, "engine": "cloud", "meta": meta, "not_visible": data.get("not_visible")}
