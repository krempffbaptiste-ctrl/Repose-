"""IRIS TEXT — OCR with Tesseract 5 (Apache-2.0), called as a subprocess (no shell).

Words below a confidence threshold are reported as "uncertain characters".
"""

from __future__ import annotations

import csv
import io
import shutil
import subprocess

import cv2
import numpy as np

from ..config import get_settings
from ..schemas import Annotation, box_from_px
from .base import Engine, EngineContext, EngineOutput, EngineUnavailable

UNCERTAIN_BELOW = 60.0


def tesseract_version() -> str | None:
    cmd = shutil.which(get_settings().tesseract_cmd)
    if not cmd:
        return None
    try:
        out = subprocess.run([cmd, "--version"], capture_output=True, text=True, timeout=10)
        return (out.stdout or out.stderr).splitlines()[0].strip()
    except Exception:
        return None


def available_languages() -> list[str]:
    cmd = shutil.which(get_settings().tesseract_cmd)
    if not cmd:
        return []
    try:
        out = subprocess.run([cmd, "--list-langs"], capture_output=True, text=True, timeout=10)
        return [ln.strip() for ln in out.stdout.splitlines()[1:] if ln.strip() and ln.strip() != "osd"]
    except Exception:
        return []


def run_tesseract(bgr: np.ndarray, langs: str, psm: int = 3) -> list[dict]:
    """Return word records with pixel boxes in the coordinates of `bgr`."""
    cmd = shutil.which(get_settings().tesseract_cmd)
    if not cmd:
        raise EngineUnavailable("tesseract binary not found")
    h, w = bgr.shape[:2]
    scale = 1.0
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    if max(h, w) < 1400:  # Tesseract works best with ~30 px glyphs
        scale = 1400 / max(h, w)
        gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    ok, png = cv2.imencode(".png", gray)
    if not ok:
        raise RuntimeError("encode failed")
    proc = subprocess.run(
        [cmd, "stdin", "stdout", "-l", langs, "--psm", str(psm), "tsv"],
        input=png.tobytes(),
        capture_output=True,
        timeout=120,
    )
    if proc.returncode != 0:
        raise RuntimeError("tesseract failed: " + proc.stderr.decode(errors="replace")[:300])
    words = []
    reader = csv.DictReader(io.StringIO(proc.stdout.decode("utf-8", errors="replace")), delimiter="\t", quoting=csv.QUOTE_NONE)
    for row in reader:
        try:
            if row["level"] != "5" or not (row.get("text") or "").strip():
                continue
            conf = float(row["conf"])
            x, y, bw, bh = (int(row[k]) / scale for k in ("left", "top", "width", "height"))
            words.append(
                {
                    "text": row["text"].strip(),
                    "conf": conf,
                    "box": [x, y, x + bw, y + bh],
                    "line_key": (int(row["block_num"]), int(row["par_num"]), int(row["line_num"])),
                }
            )
        except (KeyError, ValueError):
            continue
    return words


def group_lines(words: list[dict]) -> list[dict]:
    lines: dict[tuple, list[dict]] = {}
    for wd in words:
        lines.setdefault(wd["line_key"], []).append(wd)
    out = []
    for key, ws in sorted(lines.items()):
        ws.sort(key=lambda d: d["box"][0])
        xs1 = min(d["box"][0] for d in ws)
        ys1 = min(d["box"][1] for d in ws)
        xs2 = max(d["box"][2] for d in ws)
        ys2 = max(d["box"][3] for d in ws)
        confs = [d["conf"] for d in ws if d["conf"] >= 0]
        out.append(
            {
                "text": " ".join(d["text"] for d in ws),
                "box": [xs1, ys1, xs2, ys2],
                "mean_conf": round(float(np.mean(confs)), 1) if confs else None,
                "uncertain_words": [d["text"] for d in ws if 0 <= d["conf"] < UNCERTAIN_BELOW],
                "block": key[0],
            }
        )
    return out


class OcrEngine(Engine):
    id = "ocr"
    name = "Tesseract OCR"
    task = "ocr"
    kind = "local"
    license = "Apache-2.0 (Tesseract)"
    description = "Text zones, line text, per-word confidence, uncertain characters."

    @property
    def version(self) -> str:  # type: ignore[override]
        return tesseract_version() or "not installed"

    def available(self) -> tuple[bool, str]:
        v = tesseract_version()
        return (v is not None), ("ok" if v else "tesseract not installed")

    def run(self, ctx: EngineContext) -> EngineOutput:
        fr = ctx.language == "fr"
        langs = ctx.options.get("ocr_languages") or get_settings().ocr_languages
        avail = set(available_languages())
        langs = "+".join(lg for lg in langs.split("+") if lg in avail) or "eng"
        words = run_tesseract(ctx.image, langs)
        lines = group_lines(words)
        anns = []
        for ln in lines:
            conf = ln["mean_conf"]
            desc = ln["text"]
            if ln["uncertain_words"]:
                desc += ("\nCaractères incertains : " if fr else "\nUncertain characters: ") + ", ".join(ln["uncertain_words"])
            a = Annotation(
                type="box",
                points=box_from_px(*ln["box"], ctx.width, ctx.height),
                category="text",
                title=ln["text"][:120],
                description=desc,
                confidence=None if conf is None else round(conf / 100, 3),
                confidence_kind="ocr_score",
                method=f"Tesseract ({langs}, LSTM)",
                limitations=[
                    "Texte manuscrit, stylisé ou en perspective forte : taux d'erreur élevé."
                    if fr
                    else "Handwritten, stylised or strongly skewed text: high error rate.",
                ],
                layer="auto:ocr",
                created_by="engine",
                color="#facc15" if not ln["uncertain_words"] else "#fb923c",
                data={"text": ln["text"], "uncertain_words": ln["uncertain_words"]},
            )
            ln["annotation_id"] = a.id
            anns.append(a)
        full = "\n".join(ln["text"] for ln in lines)
        return EngineOutput(
            results={
                "languages": langs,
                "lines": lines,
                "full_text": full,
                "word_count": len(words),
                "uncertain_word_count": sum(len(ln["uncertain_words"]) for ln in lines),
                "uncertain_threshold": UNCERTAIN_BELOW,
            },
            annotations=anns,
        )
