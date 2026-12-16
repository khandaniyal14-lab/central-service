"""Shared FastAPI dependencies for multi-app Central APIs."""

from __future__ import annotations

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from app.core.jwt import decode_token
from app.db import SessionLocal
from app.models.project import Project
from app.models.user import User


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def verify_api_key(
    x_api_key: str = Header(..., alias="X-Api-Key"),
    db: Session = Depends(get_db),
) -> Project:
    """Resolve calling app from project API key (Hireline, etc.)."""
    key = (x_api_key or "").strip()
    if not key:
        raise HTTPException(status_code=403, detail="Invalid API Key")

    project = db.query(Project).filter(Project.api_key == key).first()
    if not project:
        raise HTTPException(status_code=403, detail="Invalid API Key")

    return project


def get_current_user(
    authorization: str | None = Header(None),
    db: Session = Depends(get_db),
) -> User:
    """Require Bearer JWT from Central admin UI login."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    try:
        payload = decode_token(token)
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from None

    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin role required")
    return user


def require_staff(user: User = Depends(get_current_user)) -> User:
    """Admin or operator can view; mutations still use require_admin where needed."""
    if user.role not in ("admin", "operator", "viewer"):
        raise HTTPException(status_code=403, detail="Access denied")
    return user


def mask_api_key(api_key: str | None) -> str:
    key = (api_key or "").strip()
    if len(key) <= 8:
        return "••••••••"
    return f"{'•' * 8}{key[-6:]}"
