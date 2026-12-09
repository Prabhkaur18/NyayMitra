import os
import time
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from db import get_db
from models import User

_secret = os.getenv("JWT_SECRET")
if not _secret:
    if os.getenv("VERCEL"):
        raise RuntimeError("JWT_SECRET is not set. Add it in the Vercel project settings.")
    _secret = "dev-only-secret-do-not-use-in-production"
SECRET = _secret
TOKEN_SECONDS = 7 * 24 * 3600


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:
        return False


def make_token(user: User) -> str:
    payload = {"sub": str(user.id), "role": user.role, "exp": int(time.time()) + TOKEN_SECONDS}
    return jwt.encode(payload, SECRET, algorithm="HS256")


def decode_token(token: str) -> Optional[int]:
    try:
        data = jwt.decode(token, SECRET, algorithms=["HS256"])
        return int(data["sub"])
    except Exception:
        return None


bearer = HTTPBearer(auto_error=False)


def current_user(
    creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    uid = decode_token(creds.credentials) if creds else None
    user = db.get(User, uid) if uid else None
    if not user:
        raise HTTPException(status_code=401, detail="Please log in")
    return user
