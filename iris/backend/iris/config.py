"""Runtime configuration. Every secret comes from the environment (see .env.example).

Nothing in this module may contain a real credential. Defaults are safe for local
development only; production must set IRIS_SECRET_KEY and IRIS_COOKIE_SECURE=true.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="IRIS_", env_file=".env", extra="ignore")

    env: str = Field("development", description="development | test | production")
    # Database: SQLite by default for zero-setup local runs, PostgreSQL in Docker/production.
    database_url: str = f"sqlite:///{BACKEND_ROOT / 'data' / 'iris.db'}"
    data_dir: Path = BACKEND_ROOT / "data"
    models_dir: Path = BACKEND_ROOT / "models"

    # Signing key for session tokens / asset URLs. Generated per process if absent (dev only).
    # HMAC pepper for session-token hashes. Required in production; in development a random
    # key is created once in data_dir/.dev_secret_key (0600) so sessions survive restarts.
    secret_key: str = ""
    cookie_secure: bool = False
    session_ttl_hours: int = 24 * 7
    # Proxies whose X-Forwarded-For is trusted (IPs or CIDRs). Empty = use the TCP peer.
    # Only set this when an edge proxy (e.g. Caddy in docker-compose) OVERWRITES the header:
    # the Next.js rewrite only passes through what the client sent.
    trusted_proxies: list[str] = []
    allowed_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # Upload validation
    max_upload_mb: int = 25
    max_image_pixels: int = 60_000_000
    analysis_max_side: int = 2048

    # Rate limits (requests per minute, per user or IP)
    rate_auth_per_min: int = 10
    rate_upload_per_min: int = 30
    rate_analysis_per_min: int = 20
    rate_chat_per_min: int = 20

    # Local engines
    ocr_languages: str = "fra+eng"
    tesseract_cmd: str = "tesseract"
    worker_threads: int = 2

    # Multimodal cloud engine (Anthropic). Leave the key empty to run local-only.
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-opus-5-5"
    anthropic_effort: str = "medium"
    # Indicative USD prices per million tokens, used only to estimate cost per analysis.
    anthropic_input_usd_per_mtok: float = 4.0
    anthropic_output_usd_per_mtok: float = 20.0

    # Retention purge interval (seconds)
    retention_sweep_seconds: int = 3600

    @property
    def is_production(self) -> bool:
        return self.env == "production"

    @property
    def vlm_configured(self) -> bool:
        return bool(self.anthropic_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
