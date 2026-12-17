"""Password hashing (scrypt, stdlib), session tokens and an in-memory rate limiter."""

from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
import threading
import time
from collections import defaultdict, deque

_SCRYPT_N, _SCRYPT_R, _SCRYPT_P = 2**14, 8, 1


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(password.encode(), salt=salt, n=_SCRYPT_N, r=_SCRYPT_R, p=_SCRYPT_P, dklen=32)
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${base64.b64encode(salt).decode()}${base64.b64encode(dk).decode()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, n, r, p, salt_b64, dk_b64 = stored.split("$")
        if algo != "scrypt":
            return False
        dk = hashlib.scrypt(
            password.encode(), salt=base64.b64decode(salt_b64), n=int(n), r=int(r), p=int(p), dklen=32
        )
        return hmac.compare_digest(dk, base64.b64decode(dk_b64))
    except (ValueError, TypeError):
        return False


def new_session_token() -> tuple[str, str]:
    """Returns (token for the client, HMAC hash stored server-side)."""
    token = secrets.token_urlsafe(32)
    return token, hash_token(token)


_pepper_cache: dict[str, bytes] = {}


def _pepper() -> bytes:
    from .config import get_settings

    s = get_settings()
    if s.secret_key:
        return s.secret_key.encode()
    if s.is_production:
        raise RuntimeError("IRIS_SECRET_KEY is required in production")
    path = s.data_dir / ".dev_secret_key"
    key = str(path)
    if key not in _pepper_cache:
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, "w") as f:
                f.write(secrets.token_urlsafe(48))
        _pepper_cache[key] = path.read_text().strip().encode()
    return _pepper_cache[key]


def hash_token(token: str) -> str:
    """Session tokens are stored as HMAC-SHA256(pepper, token): a leaked database alone
    does not allow forging or recognising tokens."""
    return hmac.new(_pepper(), token.encode(), hashlib.sha256).hexdigest()


class RateLimiter:
    """Sliding-window limiter, per (bucket, key). In-memory: one process only.

    A multi-instance deployment must swap this for a Redis-backed limiter (see ARCHITECTURE.md).
    """

    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def hit(self, bucket: str, key: str, limit: int, window_s: float = 60.0) -> bool:
        now = time.monotonic()
        with self._lock:
            q = self._hits[(bucket, key)]
            while q and now - q[0] > window_s:
                q.popleft()
            if len(q) >= limit:
                return False
            q.append(now)
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = RateLimiter()
