"""Image ingestion: validation, decoding, EXIF handling, derivatives, descriptors.

Supported formats: JPEG, PNG, WebP. The file type is decided by decoding, never by the
filename or the client-provided Content-Type.
"""

from __future__ import annotations

import hashlib
import io
import struct
from dataclasses import dataclass
from fractions import Fraction

import cv2
import numpy as np
from PIL import ExifTags, ImageOps
from PIL import Image as PILImage

ALLOWED_FORMATS = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
EXT = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}


class ImageValidationError(ValueError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


@dataclass
class Ingested:
    fmt: str
    mime: str
    original_bytes: bytes  # what we store as "original" (possibly metadata-stripped by user choice)
    display_bytes: bytes
    display_ext: str
    thumb_bytes: bytes
    width: int
    height: int
    sha256: str
    exif: dict
    has_gps: bool
    descriptor: list[float]


def _rational(v):
    if isinstance(v, tuple) and len(v) == 2 and v[1]:
        return v[0] / v[1]
    if isinstance(v, Fraction):
        return float(v)
    try:
        return float(v)
    except (TypeError, ValueError):
        return v


EXIF_FIELDS = {
    "Make": "make",
    "Model": "model",
    "LensModel": "lens",
    "FNumber": "f_number",
    "ExposureTime": "exposure_time_s",
    "ISOSpeedRatings": "iso",
    "PhotographicSensitivity": "iso",
    "FocalLength": "focal_length_mm",
    "FocalLengthIn35mmFilm": "focal_length_35mm",
    "DateTimeOriginal": "datetime_original",
    "ExposureBiasValue": "exposure_bias_ev",
    "Flash": "flash",
    "WhiteBalance": "white_balance_mode",
    "Software": "software",
    "Orientation": "orientation",
    "ExposureProgram": "exposure_program",
    "MeteringMode": "metering_mode",
}


def read_exif(img: PILImage.Image) -> tuple[dict, bool]:
    """Return (readable subset of EXIF, has_gps). Unknown/binary fields are dropped."""
    out: dict = {}
    has_gps = False
    try:
        exif = img.getexif()
    except Exception:
        return out, False
    merged = dict(exif.items())
    try:
        merged.update(exif.get_ifd(ExifTags.IFD.Exif))
    except Exception:
        pass
    for tag_id, value in merged.items():
        name = ExifTags.TAGS.get(tag_id)
        if name in EXIF_FIELDS:
            if isinstance(value, bytes):
                continue
            v = _rational(value)
            if isinstance(v, str):
                v = v.strip("\x00 ").strip()[:120]
            if isinstance(v, float):
                v = round(v, 6)
            out[EXIF_FIELDS[name]] = v
    try:
        gps = exif.get_ifd(ExifTags.IFD.GPSInfo)
        if gps:
            has_gps = True
            lat = _dms(gps.get(2), gps.get(1))
            lon = _dms(gps.get(4), gps.get(3))
            if lat is not None and lon is not None:
                out["gps"] = {"lat": round(lat, 6), "lon": round(lon, 6)}
    except Exception:
        pass
    return out, has_gps


def _dms(values, ref) -> float | None:
    try:
        d, m, s = (float(_rational(v)) for v in values)
        dec = d + m / 60 + s / 3600
        if ref in ("S", "W", b"S", b"W"):
            dec = -dec
        return dec
    except Exception:
        return None


# ---------------------------------------------------------------- metadata removal


def _jpeg_segments(data: bytes):
    """Yield (marker, segment_bytes) for a JPEG up to SOS; then ('SOS', rest)."""
    if data[:2] != b"\xff\xd8":
        raise ImageValidationError("bad_jpeg", "Invalid JPEG stream")
    i = 2
    yield "SOI", data[:2]
    while i < len(data):
        if data[i] != 0xFF:
            raise ImageValidationError("bad_jpeg", "Corrupted JPEG segment")
        marker = data[i + 1]
        if marker == 0xDA:  # start of scan: rest is entropy-coded data
            yield "SOS", data[i:]
            return
        if marker in (0xD8, 0x01) or 0xD0 <= marker <= 0xD7:
            yield marker, data[i : i + 2]
            i += 2
            continue
        (length,) = struct.unpack(">H", data[i + 2 : i + 4])
        yield marker, data[i : i + 2 + length]
        i += 2 + length


def strip_jpeg_metadata(data: bytes, keep_exif: bytes | None) -> bytes:
    """Losslessly remove APP1 (EXIF/XMP), APP13 (IPTC) and COM segments from a JPEG.

    `keep_exif` (raw 'Exif\\0\\0' payload) is re-inserted when given (e.g. EXIF without GPS).
    Pixel data is untouched.
    """
    kept = [(m, s) for m, s in _jpeg_segments(data) if m not in (0xE1, 0xED, 0xFE)]  # APP1, APP13, COM
    if keep_exif:
        if len(keep_exif) > 65000:
            raise ImageValidationError("exif_too_large", "EXIF block too large")
        app1 = b"\xff\xe1" + struct.pack(">H", len(keep_exif) + 2) + keep_exif
        idx = 2 if len(kept) > 1 and kept[1][0] == 0xE0 else 1  # after JFIF APP0 when present
        kept.insert(idx, ("APP1", app1))
    return b"".join(s for _, s in kept)


def remove_metadata(data: bytes, fmt: str, *, gps_only: bool) -> bytes:
    """Return the image bytes without GPS (gps_only) or without any metadata.

    JPEG: lossless segment surgery. When all metadata is removed, the Orientation tag is
    kept so the photo is still displayed upright. PNG/WebP: re-encoded losslessly.
    """
    img = PILImage.open(io.BytesIO(data))
    exif = img.getexif()
    if gps_only:
        if ExifTags.IFD.GPSInfo in exif:
            del exif[ExifTags.IFD.GPSInfo]
        kept = exif
    else:
        orientation = exif.get(0x0112)
        kept = PILImage.Exif()
        if orientation:
            kept[0x0112] = orientation
    if fmt == "JPEG":
        payload = kept.tobytes() if len(kept) else None
        if payload and not payload.startswith(b"Exif\x00\x00"):
            payload = b"Exif\x00\x00" + payload
        return strip_jpeg_metadata(data, payload)
    buf = io.BytesIO()
    params: dict = {}
    if len(kept):
        params["exif"] = kept.tobytes()
    if fmt == "PNG":
        img.save(buf, format="PNG", **params)
    else:
        img.save(buf, format="WEBP", lossless=True, **params)
    return buf.getvalue()


# ---------------------------------------------------------------- ingestion


def ingest(
    data: bytes,
    *,
    max_bytes: int,
    max_pixels: int,
    strip_gps: bool,
    strip_all: bool,
) -> Ingested:
    if len(data) == 0:
        raise ImageValidationError("empty", "Empty file")
    if len(data) > max_bytes:
        raise ImageValidationError("too_large", f"File exceeds {max_bytes // (1024 * 1024)} MB")
    PILImage.MAX_IMAGE_PIXELS = max_pixels
    try:
        probe = PILImage.open(io.BytesIO(data))
        fmt = probe.format or ""
        if fmt not in ALLOWED_FORMATS:
            raise ImageValidationError("unsupported_format", f"Unsupported format: {fmt or 'unknown'}")
        if probe.width * probe.height > max_pixels:
            raise ImageValidationError("too_many_pixels", "Image resolution too large")
        probe.verify()  # structural check
        img = PILImage.open(io.BytesIO(data))
        img.load()
    except ImageValidationError:
        raise
    except PILImage.DecompressionBombError as e:
        raise ImageValidationError("too_many_pixels", "Image resolution too large") from e
    except Exception as e:
        raise ImageValidationError("corrupt", "File is not a valid image") from e
    if getattr(img, "n_frames", 1) > 1 and fmt != "PNG":
        raise ImageValidationError("animated", "Animated images are not supported")

    exif, has_gps = read_exif(img)
    original = data
    if strip_all:
        original = remove_metadata(data, fmt, gps_only=False)
        exif = {k: v for k, v in exif.items() if k == "orientation"}
        has_gps = False
    elif strip_gps and has_gps:
        original = remove_metadata(data, fmt, gps_only=True)
        exif.pop("gps", None)
        has_gps = False

    display = ImageOps.exif_transpose(img)
    display = _to_rgb(display)
    w, h = display.size
    dbuf = io.BytesIO()
    if fmt == "JPEG":
        display.save(dbuf, format="JPEG", quality=95, subsampling=0)
        dext = "jpg"
    else:
        display.save(dbuf, format="PNG", optimize=False, compress_level=3)
        dext = "png"
    thumb = display.copy()
    thumb.thumbnail((480, 480))
    tbuf = io.BytesIO()
    thumb.save(tbuf, format="JPEG", quality=82)

    return Ingested(
        fmt=fmt,
        mime=ALLOWED_FORMATS[fmt],
        original_bytes=original,
        display_bytes=dbuf.getvalue(),
        display_ext=dext,
        thumb_bytes=tbuf.getvalue(),
        width=w,
        height=h,
        sha256=hashlib.sha256(data).hexdigest(),
        exif=exif,
        has_gps=has_gps,
        descriptor=visual_descriptor(pil_to_bgr(display)),
    )


def _to_rgb(img: PILImage.Image) -> PILImage.Image:
    if img.mode == "RGB":
        return img
    if img.mode in ("RGBA", "LA", "P"):
        rgba = img.convert("RGBA")
        bg = PILImage.new("RGB", rgba.size, (255, 255, 255))
        bg.paste(rgba, mask=rgba.split()[3])
        return bg
    if img.mode in ("I;16", "I"):
        arr = np.asarray(img, dtype=np.float32)
        arr = (255 * (arr - arr.min()) / max(1.0, float(arr.max() - arr.min()))).astype(np.uint8)
        return PILImage.fromarray(arr).convert("RGB")
    return img.convert("RGB")


def pil_to_bgr(img: PILImage.Image) -> np.ndarray:
    return cv2.cvtColor(np.asarray(_to_rgb(img)), cv2.COLOR_RGB2BGR)


def decode_bgr(display_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(display_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ImageValidationError("corrupt", "Cannot decode image")
    return img


def working_copy(img: np.ndarray, max_side: int) -> tuple[np.ndarray, float]:
    """Downscale for analysis. Returns (image, scale) with scale = working / display."""
    h, w = img.shape[:2]
    s = min(1.0, max_side / max(h, w))
    if s < 1.0:
        img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    return img, s


def visual_descriptor(bgr: np.ndarray) -> list[float]:
    """64-d classical descriptor: HSV colour histogram (48) + gradient orientations (16).

    Not semantic: it finds images with similar colours/textures, not similar meaning.
    """
    small = cv2.resize(bgr, (256, 256), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(small, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1, 2], None, [12, 2, 2], [0, 180, 0, 256, 0, 256]).flatten()
    hist = hist / max(1.0, hist.sum())
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1)
    mag, ang = cv2.cartToPolar(gx, gy, angleInDegrees=True)
    bins = (ang % 180 / (180 / 16)).astype(int).clip(0, 15)
    ohist = np.bincount(bins.ravel(), weights=mag.ravel(), minlength=16)
    ohist = ohist / max(1e-6, ohist.sum())
    v = np.concatenate([hist, ohist]).astype(np.float64)
    v = v / max(1e-9, np.linalg.norm(v))
    return [round(float(x), 6) for x in v]


def cosine(a: list[float], b: list[float]) -> float:
    va, vb = np.asarray(a), np.asarray(b)
    return float(va @ vb / max(1e-9, np.linalg.norm(va) * np.linalg.norm(vb)))


def encode_png_rgba(rgba: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".png", cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
    if not ok:
        raise RuntimeError("PNG encoding failed")
    return buf.tobytes()


def heatmap_rgba(values: np.ndarray, out_w: int, out_h: int, alpha_max: float = 0.65) -> np.ndarray:
    """Map values in [0,1] to an RGBA heat overlay (transparent where low)."""
    v = np.clip(values.astype(np.float32), 0, 1)
    v = cv2.resize(v, (out_w, out_h), interpolation=cv2.INTER_CUBIC)
    v = np.clip(v, 0, 1)
    colored = cv2.applyColorMap((v * 255).astype(np.uint8), cv2.COLORMAP_TURBO)
    rgb = cv2.cvtColor(colored, cv2.COLOR_BGR2RGB)
    a = (np.clip(v * 1.4, 0, 1) * alpha_max * 255).astype(np.uint8)
    return np.dstack([rgb, a])
