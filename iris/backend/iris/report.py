"""Professional analysis report: self-contained, printable HTML (Print → PDF in any browser).

All dynamic text is HTML-escaped. The report states which engines produced each finding and
their limitations, so it can be audited and reproduced.
"""

from __future__ import annotations

import base64
from datetime import UTC, datetime
from html import escape

from .engines.registry import ENGINES
from .schemas import Annotation

T = {
    "fr": {
        "title": "Rapport d'analyse",
        "generated": "Généré le",
        "image": "Image",
        "dimensions": "Dimensions",
        "mode": "Mode d'analyse",
        "engines": "Moteurs exécutés",
        "summary": "Synthèse",
        "photo": "Analyse photographique",
        "reco": "Recommandations",
        "objects": "Objets détectés",
        "text": "Texte (OCR)",
        "pose": "Postures",
        "change": "Comparaison à la référence",
        "science": "Mesures",
        "vlm": "Analyse multimodale (IA cloud)",
        "annotations": "Annotations",
        "limits": "Limites et avertissements",
        "repro": "Reproductibilité",
        "metric": "Mesure",
        "value": "Valeur",
        "verdict": "Verdict",
        "no_data": "Aucune donnée.",
        "disclaimer": "Ce rapport décrit des observations visuelles produites par des algorithmes et, le cas échéant, un modèle d'IA. "
        "Il ne constitue ni une expertise certifiée, ni un diagnostic médical, structurel ou de sécurité. "
        "Les scores de confiance des détecteurs ne sont pas des probabilités calibrées.",
    },
    "en": {
        "title": "Analysis report",
        "generated": "Generated on",
        "image": "Image",
        "dimensions": "Dimensions",
        "mode": "Analysis mode",
        "engines": "Engines run",
        "summary": "Summary",
        "photo": "Photographic analysis",
        "reco": "Recommendations",
        "objects": "Detected objects",
        "text": "Text (OCR)",
        "pose": "Poses",
        "change": "Comparison with reference",
        "science": "Measurements",
        "vlm": "Multimodal analysis (cloud AI)",
        "annotations": "Annotations",
        "limits": "Limitations and warnings",
        "repro": "Reproducibility",
        "metric": "Metric",
        "value": "Value",
        "verdict": "Verdict",
        "no_data": "No data.",
        "disclaimer": "This report describes visual observations produced by algorithms and, where applicable, an AI model. "
        "It is not a certified expert assessment, nor a medical, structural or safety diagnosis. "
        "Detector confidence scores are not calibrated probabilities.",
    },
}

CSS = """
:root{--ink:#0b1020;--blue:#2f7bff;--cyan:#22d3ee;--muted:#5b6478}
*{box-sizing:border-box}body{font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:var(--ink);margin:0;background:#fff}
header{background:#05070f;color:#fff;padding:28px 40px}header .brand{letter-spacing:.3em;font-size:12px;color:var(--cyan)}
header h1{margin:6px 0 2px;font-size:26px}header p{margin:0;color:#aab3c5;font-size:13px}
main{padding:24px 40px;max-width:1100px}h2{font-size:17px;border-bottom:2px solid var(--blue);padding-bottom:4px;margin-top:28px}
table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #e3e7ef;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f4f6fb}img.main{max-width:100%;border:1px solid #d8deea;border-radius:6px}
.tag{display:inline-block;padding:1px 8px;border-radius:10px;background:#e8f0ff;color:#1747a6;font-size:12px}
.muted{color:var(--muted);font-size:12px}.sw{display:inline-block;width:14px;height:14px;border-radius:3px;vertical-align:middle;margin-right:4px;border:1px solid #ccc}
footer{padding:20px 40px;color:var(--muted);font-size:12px;border-top:1px solid #e3e7ef}
@media print{header{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{break-after:avoid}tr{break-inside:avoid}}
"""


def _row(k, v, verdict=""):
    return f"<tr><td>{escape(str(k))}</td><td>{escape(str(v))}</td><td>{escape(str(verdict))}</td></tr>"


def build_report(
    *,
    lang: str,
    image: dict,
    analysis: dict | None,
    annotations: list[Annotation],
    rendered_png: bytes,
) -> str:
    t = T["fr" if lang == "fr" else "en"]
    res = (analysis or {}).get("results", {})
    now = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    parts: list[str] = []
    parts.append(f"<!DOCTYPE html><html lang='{escape(lang)}'><head><meta charset='utf-8'>")
    parts.append(f"<title>IRIS VISION AI — {escape(t['title'])}</title><style>{CSS}</style></head><body>")
    parts.append(
        "<header><div class='brand'>IRIS VISION AI · SEE BEYOND THE IMAGE</div>"
        f"<h1>{escape(t['title'])}</h1><p>{escape(t['generated'])} {now} · {escape(image['filename'])}</p></header><main>"
    )
    b64 = base64.b64encode(rendered_png).decode()
    parts.append(f"<img class='main' alt='' src='data:image/png;base64,{b64}'>")
    parts.append("<h2>" + escape(t["summary"]) + "</h2><table>")
    parts.append(_row(t["image"], image["filename"]))
    parts.append(_row(t["dimensions"], f"{image['width']} × {image['height']} px"))
    if analysis:
        parts.append(_row(t["mode"], analysis["mode"]))
        prog = ", ".join(f"{p['engine']} ({p['status']})" for p in analysis.get("progress", []))
        parts.append(_row(t["engines"], prog))
    parts.append("</table>")

    ph = res.get("photography")
    if ph:
        parts.append(f"<h2>{escape(t['photo'])}</h2><table><tr><th>{t['metric']}</th><th>{t['value']}</th><th>{t['verdict']}</th></tr>")
        e = ph["exposure"]
        parts.append(_row("Exposition / Exposure", f"median {e['median']}, highlights {e['clipped_highlights_pct']}%, shadows {e['crushed_shadows_pct']}%", e["verdict"]))
        parts.append(_row("Contraste / Contrast", f"RMS {ph['contrast']['rms']}, range {ph['contrast']['dynamic_range']}", ph["contrast"]["verdict"]))
        parts.append(_row("Saturation", f"mean {ph['saturation']['mean_saturation']}, colourfulness {ph['saturation']['colorfulness']}", ph["saturation"]["verdict"]))
        wb = ph["white_balance"]
        parts.append(_row("Balance des blancs / White balance", f"a={wb['neutral_a']} b={wb['neutral_b']} ({wb['method']})", ", ".join(wb["cast"])))
        sh = ph["sharpness"]
        parts.append(_row("Netteté / Sharpness", f"Tenengrad p90 {sh['tenengrad_p90']}, DoF {sh['apparent_depth_of_field']}", sh["verdict"]))
        parts.append(_row("Bruit / Noise", f"σ {ph['noise']['sigma_8bit']}", ph["noise"]["verdict"]))
        c = ph["composition"]
        parts.append(_row("Composition", f"thirds score {c['rule_of_thirds_score']}, balance L/R {c['balance_left_right']}", c["placement"]))
        parts.append(_row("Symétrie / Symmetry", f"L/R {ph['symmetry']['left_right']}, T/B {ph['symmetry']['top_bottom']}", ph["symmetry"]["verdict"]))
        ln = ph["lines"]
        parts.append(_row("Lignes / Lines", f"horizon tilt {ln['horizon_tilt_deg']}°, verticals {ln['vertical_deviation_deg']}°", ""))
        parts.append("</table><p>" + "".join(
            f"<span class='sw' style='background:{escape(col['hex'])}'></span>{escape(col['name'])} {col['share']:.0%} &nbsp; " for col in ph["colors"]
        ) + "</p>")
        parts.append(f"<h2>{escape(t['reco'])}</h2><ul>")
        for r in ph["recommendations"]:
            parts.append(f"<li><span class='tag'>{escape(r['severity'])}</span> {escape(r['text'])} <span class='muted'>({escape(r['evidence'])})</span></li>")
        parts.append("</ul>")
    det = res.get("detection")
    if det:
        parts.append(f"<h2>{escape(t['objects'])}</h2><p>{escape(det['summary'])}</p>")
        if det.get("relations"):
            parts.append("<ul>" + "".join(f"<li>{escape(r)}</li>" for r in det["relations"]) + "</ul>")
    ocr = res.get("ocr")
    if ocr:
        parts.append(f"<h2>{escape(t['text'])}</h2><pre style='white-space:pre-wrap'>{escape(ocr.get('full_text') or t['no_data'])}</pre>")
        parts.append(f"<p class='muted'>{ocr['word_count']} words, {ocr['uncertain_word_count']} uncertain (&lt; {ocr['uncertain_threshold']})</p>")
    pose = res.get("pose")
    if pose and pose.get("people"):
        parts.append(f"<h2>{escape(t['pose'])}</h2><table>")
        for p in pose["people"]:
            angles = ", ".join(f"{k} {v}°" for k, v in p["joint_angles_deg"].items())
            parts.append(_row(f"#{p['index'] + 1}", angles, f"trunk {p['trunk_inclination_deg']}°"))
        parts.append("</table>")
    ch = res.get("change")
    if ch and not ch.get("skipped"):
        parts.append(f"<h2>{escape(t['change'])}</h2><table>")
        parts.append(_row("SSIM", ch["global_ssim"]))
        parts.append(_row("Changed area", f"{ch['changed_fraction']:.3%}"))
        parts.append(_row("Regions", len(ch["regions"])))
        parts.append(_row("Registration", f"{ch['registration']['method']} ({ch['registration']['inliers']} inliers)"))
        parts.append("</table>")
    sci = res.get("science")
    if sci:
        parts.append(f"<h2>{escape(t['science'])}</h2><table>")
        for k in ("count", "count_excluding_border", "area_px_mean", "area_px_median", "coverage_fraction"):
            parts.append(_row(k, sci[k]))
        parts.append(_row("calibration", sci.get("calibration") or "none"))
        parts.append("</table>")
    vlm = res.get("vlm")
    if vlm:
        parts.append(f"<h2>{escape(t['vlm'])}</h2><p>{escape(vlm.get('scene_description', ''))}</p><ul>")
        for o in vlm.get("observations", []):
            parts.append(f"<li><b>{escape(o['title'])}</b> — {escape(o['detail'])} <span class='tag'>{escape(o['certainty'])}</span></li>")
        parts.append("</ul>")
        if vlm.get("not_determinable"):
            parts.append("<p class='muted'>" + escape(" · ".join(vlm["not_determinable"])) + "</p>")

    parts.append(f"<h2>{escape(t['annotations'])} ({len(annotations)})</h2><table><tr><th>#</th><th>{t['metric']}</th><th>Méthode / Method</th><th>Conf.</th></tr>")
    for i, a in enumerate(annotations[:400], 1):
        conf = "—" if a.confidence is None else f"{a.confidence:.2f} ({a.confidence_kind})"
        parts.append(
            f"<tr><td>{i}</td><td><b>{escape(a.title or a.type)}</b> <span class='tag'>{escape(a.category)}</span><br>"
            f"<span class='muted'>{escape(a.description[:300])}</span></td><td>{escape(a.method)}</td><td>{escape(conf)}</td></tr>"
        )
    parts.append("</table>")
    limits = sorted({lim for a in annotations for lim in a.limitations})
    parts.append(f"<h2>{escape(t['limits'])}</h2><ul>" + "".join(f"<li>{escape(x)}</li>" for x in limits) + f"<li>{escape(t['disclaimer'])}</li></ul>")
    parts.append(f"<h2>{escape(t['repro'])}</h2><table>")
    for eid in [p["engine"] for p in (analysis or {}).get("progress", [])]:
        eng = ENGINES.get(eid)
        if eng:
            parts.append(_row(eng.name, eng.version, eng.license))
    if ph:
        parts.append(_row("thresholds", ph.get("thresholds")))
    parts.append("</table></main>")
    parts.append("<footer>IRIS VISION AI — image originale préservée / original image preserved; annotations stored in a separate layer.</footer></body></html>")
    return "".join(parts)
