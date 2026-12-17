"""Object storage abstraction. MVP: local filesystem with per-user prefixes.

Keys are generated server-side (never from user filenames) to prevent path traversal.
An S3-compatible adapter can implement the same three methods.
"""

from __future__ import annotations

import os
import secrets
from pathlib import Path

from .config import get_settings


class LocalStorage:
    def __init__(self, root: Path) -> None:
        self.root = root.resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        p = (self.root / key).resolve()
        if self.root not in p.parents:
            raise ValueError("invalid storage key")
        return p

    def new_key(self, user_id: str, ext: str) -> str:
        if not ext.isalnum():
            raise ValueError("invalid extension")
        return f"{user_id}/{secrets.token_hex(16)}.{ext}"

    def put(self, key: str, data: bytes) -> None:
        p = self._path(key)
        p.parent.mkdir(parents=True, exist_ok=True)
        tmp = p.with_suffix(p.suffix + ".tmp")
        tmp.write_bytes(data)
        os.replace(tmp, p)

    def get(self, key: str) -> bytes:
        return self._path(key).read_bytes()

    def delete(self, key: str) -> None:
        try:
            self._path(key).unlink()
        except FileNotFoundError:
            pass


_storage: LocalStorage | None = None


def get_storage() -> LocalStorage:
    global _storage
    if _storage is None:
        _storage = LocalStorage(get_settings().data_dir / "objects")
    return _storage


def reset_storage() -> None:
    global _storage
    _storage = None
