from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import or_
from sqlalchemy.orm import Session

from auth import current_user
from db import get_db
from models import Lawyer, User
from serializers import lawyer_out

router = APIRouter(prefix="/api/lawyers", tags=["lawyers"])

CATEGORIES = ["Family", "Property", "Criminal", "Consumer", "Cyber", "Employment"]


class LawyerUpdate(BaseModel):
    bio: Optional[str] = Field(default=None, max_length=2000)
    fee: Optional[int] = Field(default=None, ge=0, le=100000)
    is_online: Optional[bool] = None
    city: Optional[str] = Field(default=None, max_length=80)
    languages: Optional[List[str]] = None
    practice_areas: Optional[List[str]] = None


@router.get("/categories")
def categories():
    return CATEGORIES


@router.get("")
def list_lawyers(
    category: Optional[str] = None,
    q: Optional[str] = Query(default=None, max_length=100),
    language: Optional[str] = None,
    online: Optional[bool] = None,
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Lawyer).join(User, Lawyer.user_id == User.id).filter(Lawyer.verified.is_(True))
    if category:
        query = query.filter(Lawyer.category.ilike(category))
    if language:
        query = query.filter(Lawyer.languages.ilike(f"%{language}%"))
    if online is not None:
        query = query.filter(Lawyer.is_online.is_(online))
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(User.name.ilike(like), Lawyer.practice_areas.ilike(like), Lawyer.city.ilike(like), Lawyer.category.ilike(like))
        )
    rows = query.order_by(Lawyer.is_online.desc(), Lawyer.id).limit(limit).all()
    return [lawyer_out(l) for l in rows]


@router.put("/me")
def update_me(body: LawyerUpdate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    lawyer = user.lawyer
    if not lawyer:
        raise HTTPException(status_code=403, detail="Only lawyers can update a lawyer profile")
    data = body.model_dump(exclude_unset=True)
    for key in ("bio", "fee", "is_online", "city"):
        if key in data and data[key] is not None:
            setattr(lawyer, key, data[key])
    if "languages" in data and data["languages"] is not None:
        lawyer.languages = ", ".join(data["languages"])
    if "practice_areas" in data and data["practice_areas"] is not None:
        lawyer.practice_areas = ", ".join(data["practice_areas"])
        if data["practice_areas"]:
            lawyer.category = data["practice_areas"][0]
    db.commit()
    return lawyer_out(lawyer)


@router.get("/{lawyer_id:int}")
def get_lawyer(lawyer_id: int, db: Session = Depends(get_db)):
    lawyer = db.get(Lawyer, lawyer_id)
    if not lawyer or not lawyer.verified:
        raise HTTPException(status_code=404, detail="Lawyer not found")
    return lawyer_out(lawyer)
