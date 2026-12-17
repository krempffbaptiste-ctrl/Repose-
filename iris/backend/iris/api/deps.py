"""Shared API dependencies: authentication, ownership checks, rate limiting, auditing."""

from __future__ import annotations

import ipaddress
from datetime import UTC, datetime
from functools import lru_cache

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import AuditLog, AuthSession, Image, User, get_db
from ..security import hash_token, rate_limiter

COOKIE = "iris_session"


@lru_cache(maxsize=8)
def _trusted_nets(spec: tuple[str, ...]) -> tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...]:
    return tuple(ipaddress.ip_network(s.strip(), strict=False) for s in spec if s.strip())


def _is_trusted(ip: str, nets) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return False
    return any(addr in n for n in nets)


def client_ip(request: Request) -> str:
    """Real client address. X-Forwarded-For is honoured only when the direct peer is a
    configured trusted proxy (e.g. the Next.js server); the right-most untrusted hop wins,
    so a client cannot spoof its address by sending the header itself."""
    peer = request.client.host if request.client else "unknown"
    nets = _trusted_nets(tuple(get_settings().trusted_proxies))
    if not _is_trusted(peer, nets):
        return peer
    hops = [h.strip() for h in request.headers.get("x-forwarded-for", "").split(",") if h.strip()]
    for hop in reversed(hops):
        if not _is_trusted(hop, nets):
            return hop
    return peer


def _token(request: Request) -> str | None:
    auth = request.headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        return auth[7:].strip()
    return request.cookies.get(COOKIE)


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    tok = _token(request)
    if not tok:
        raise HTTPException(401, detail={"code": "unauthenticated"})
    sess = db.scalar(select(AuthSession).where(AuthSession.token_hash == hash_token(tok)))
    now = datetime.now(UTC)
    if sess is None or sess.revoked:
        raise HTTPException(401, detail={"code": "unauthenticated"})
    exp = sess.expires_at if sess.expires_at.tzinfo else sess.expires_at.replace(tzinfo=UTC)
    if exp < now:
        raise HTTPException(401, detail={"code": "session_expired"})
    user = db.get(User, sess.user_id)
    if user is None:
        raise HTTPException(401, detail={"code": "unauthenticated"})
    request.state.user_id = user.id
    return user


def limit_ip(bucket: str, per_min_attr: str):
    """Rate limit for unauthenticated endpoints (keyed by client IP)."""

    def dep(request: Request) -> None:
        if not rate_limiter.hit(bucket, client_ip(request), getattr(get_settings(), per_min_attr)):
            raise HTTPException(429, detail={"code": "rate_limited"})

    return dep


def limit_user(bucket: str, per_min_attr: str):
    """Authenticate, then rate limit per user. Returns the user."""

    def dep(user: User = Depends(current_user)) -> User:
        if not rate_limiter.hit(bucket, user.id, getattr(get_settings(), per_min_attr)):
            raise HTTPException(429, detail={"code": "rate_limited"})
        return user

    return dep


def owned_image(image_id: str, user: User, db: Session) -> Image:
    img = db.get(Image, image_id)
    if img is None or img.user_id != user.id:  # same response for "absent" and "not yours"
        raise HTTPException(404, detail={"code": "not_found"})
    return img


def audit(db: Session, user_id: str | None, action: str, target: str = "") -> None:
    db.add(AuditLog(user_id=user_id, action=action, target=target[:80]))
