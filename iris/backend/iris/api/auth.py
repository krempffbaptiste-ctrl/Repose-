from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import get_settings
from ..db import AuthSession, Image, User, UserSettings, get_db
from ..security import hash_password, hash_token, new_session_token, rate_limiter, verify_password
from ..storage import get_storage
from .deps import COOKIE, _token, audit, current_user, limit_ip
from .images import delete_image_files

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Constant dummy hash so that login timing does not reveal whether an email exists.
_DUMMY = hash_password("not-a-real-password-iris")


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=10, max_length=200)
    display_name: str = Field(default="", max_length=80)

    @field_validator("email")
    @classmethod
    def _email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or v.startswith("@") or v.endswith("@") or " " in v:
            raise ValueError("invalid email")
        return v


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=200)


def user_out(u: User) -> dict:
    return {"id": u.id, "email": u.email, "display_name": u.display_name, "plan": u.plan_code, "created_at": u.created_at.isoformat()}


def _start_session(db: Session, response: Response, user: User) -> None:
    s = get_settings()
    token, th = new_session_token()
    db.add(AuthSession(user_id=user.id, token_hash=th, expires_at=datetime.now(UTC) + timedelta(hours=s.session_ttl_hours)))
    response.set_cookie(
        COOKIE,
        token,
        max_age=s.session_ttl_hours * 3600,
        httponly=True,
        secure=s.cookie_secure,
        samesite="strict",
        path="/",
    )


@router.post("/register", dependencies=[Depends(limit_ip("auth", "rate_auth_per_min"))])
def register(body: Credentials, response: Response, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == body.email)):
        raise HTTPException(409, detail={"code": "email_taken"})
    u = User(email=body.email, password_hash=hash_password(body.password), display_name=body.display_name.strip())
    u.settings = UserSettings()
    db.add(u)
    db.flush()
    audit(db, u.id, "auth.register")
    _start_session(db, response, u)
    return user_out(u)


@router.post("/login", dependencies=[Depends(limit_ip("auth", "rate_auth_per_min"))])
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    # Per-account limit too: brute force on one account is capped whatever the source IP.
    if not rate_limiter.hit("login_account", email, get_settings().rate_auth_per_min):
        raise HTTPException(429, detail={"code": "rate_limited"})
    u = db.scalar(select(User).where(User.email == email))
    if u is None:
        verify_password(body.password, _DUMMY)
        raise HTTPException(401, detail={"code": "invalid_credentials"})
    if not verify_password(body.password, u.password_hash):
        audit(db, u.id, "auth.login_failed")
        raise HTTPException(401, detail={"code": "invalid_credentials"})
    _start_session(db, response, u)
    audit(db, u.id, "auth.login")
    return user_out(u)


@router.post("/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    tok = _token(request)
    if tok:
        sess = db.scalar(select(AuthSession).where(AuthSession.token_hash == hash_token(tok)))
        if sess:
            sess.revoked = True
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


class DeleteAccountIn(BaseModel):
    password: str = Field(max_length=200)


@router.post("/delete-account")
def delete_account(body: DeleteAccountIn, response: Response, user: User = Depends(current_user), db: Session = Depends(get_db)):
    """Deletes the account and every photo, annotation, analysis and conversation."""
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(403, detail={"code": "invalid_credentials"})
    storage = get_storage()
    for img in db.scalars(select(Image).where(Image.user_id == user.id)).all():
        delete_image_files(db, img, storage)
    audit(db, user.id, "auth.delete_account")
    db.delete(user)
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}
