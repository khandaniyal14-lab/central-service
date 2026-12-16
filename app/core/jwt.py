"""Admin JWT helpers for Central UI (not used by Hireline API-key calls)."""

from __future__ import annotations

import datetime
import os

from jose import JWTError, jwt

SECRET = os.getenv("CENTRAL_JWT_SECRET", "central-admin-dev-secret-change-me")
ALGORITHM = "HS256"
EXPIRE_HOURS = 8


def create_token(*, username: str, role: str) -> str:
    payload = {
        "sub": username,
        "role": role,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=EXPIRE_HOURS),
    }
    return jwt.encode(payload, SECRET, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise ValueError("Invalid or expired token") from exc
