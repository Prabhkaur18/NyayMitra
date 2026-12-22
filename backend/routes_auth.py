import os
import secrets
from typing import List, Literal, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from auth import current_user, hash_password, make_token, verify_password
from db import get_db
from models import Lawyer, User
from serializers import user_out

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Literal["user", "lawyer"] = "user"
    bar_council_no: Optional[str] = Field(default=None, max_length=50)
    practice_areas: Optional[List[str]] = None
    languages: Optional[List[str]] = None
    city: Optional[str] = Field(default=None, max_length=80)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=72)


@router.post("/register", status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    if body.role == "lawyer" and not body.bar_council_no:
        raise HTTPException(status_code=422, detail="Bar Council enrollment number is required for lawyers")
    user = User(
        name=body.name.strip(),
        email=email,
        phone=body.phone,
        password_hash=hash_password(body.password),
        role=body.role,
    )
    db.add(user)
    db.flush()
    if body.role == "lawyer":
        areas = [a.strip() for a in (body.practice_areas or []) if a.strip()]
        db.add(
            Lawyer(
                user_id=user.id,
                bar_council_no=body.bar_council_no,
                category=areas[0] if areas else "General",
                practice_areas=", ".join(areas),
                languages=", ".join(body.languages or []),
                city=body.city,
                verified=os.getenv("AUTO_VERIFY_LAWYERS", "true").lower() == "true",
            )
        )
    db.commit()
    db.refresh(user)
    return {"token": make_token(user), "user": user_out(user)}


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    return {"token": make_token(user), "user": user_out(user)}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@router.post("/demo", status_code=201)
def demo(db: Session = Depends(get_db)):
    """One-click demo: a fresh visitor account with the free chat still available."""
    tag = secrets.token_hex(4)
    user = User(
        name="Demo visitor",
        email=f"visitor-{tag}@demo.nyaymitra.app",
        password_hash=hash_password(secrets.token_urlsafe(16)),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": make_token(user), "user": user_out(user)}
