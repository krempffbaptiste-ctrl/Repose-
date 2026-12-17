"""Common engine interface. Each engine can be replaced independently behind this contract."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

import numpy as np

from ..schemas import Annotation


@dataclass
class EngineContext:
    image: np.ndarray  # display image, BGR uint8, full resolution
    work: np.ndarray  # downscaled working copy (BGR)
    scale: float  # work = image * scale
    exif: dict
    options: dict[str, Any] = field(default_factory=dict)
    previous: dict[str, Any] = field(default_factory=dict)  # results of engines that ran before
    add_asset: Callable[[str, bytes], str] | None = None  # (kind, png bytes) -> asset id
    language: str = "fr"

    @property
    def width(self) -> int:
        return int(self.image.shape[1])

    @property
    def height(self) -> int:
        return int(self.image.shape[0])


@dataclass
class EngineOutput:
    results: dict[str, Any]
    annotations: list[Annotation] = field(default_factory=list)
    cost_usd: float = 0.0


class EngineUnavailable(RuntimeError):
    """Raised when an engine cannot run (missing model, missing key...). Never faked."""


class Engine:
    id: str = "base"
    name: str = "Base"
    task: str = "generic"
    kind: str = "local"  # local | cloud
    license: str = ""
    version: str = ""
    description: str = ""

    def available(self) -> tuple[bool, str]:
        return True, "ok"

    def run(self, ctx: EngineContext) -> EngineOutput:  # pragma: no cover - interface
        raise NotImplementedError

    def info(self) -> dict[str, Any]:
        ok, reason = self.available()
        return {
            "id": self.id,
            "name": self.name,
            "task": self.task,
            "kind": self.kind,
            "license": self.license,
            "version": self.version,
            "description": self.description,
            "available": ok,
            "reason": reason,
        }
