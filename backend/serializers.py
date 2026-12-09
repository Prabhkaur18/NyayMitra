from typing import Optional

from models import Booking, Lawyer, Message, User


def split(text: Optional[str]) -> list:
    return [p.strip() for p in (text or "").split(",") if p.strip()]


def user_out(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "role": u.role,
        "free_chat_used": u.free_chat_used,
        "lawyer_id": u.lawyer.id if u.lawyer else None,
    }


def lawyer_out(l: Lawyer) -> dict:
    return {
        "id": l.id,
        "name": l.user.name,
        "category": l.category,
        "practice_areas": split(l.practice_areas),
        "languages": split(l.languages),
        "city": l.city,
        "bio": l.bio,
        "fee": l.fee,
        "is_online": l.is_online,
        "is_sample": l.is_sample,
        "verified": l.verified,
    }


def booking_out(b: Booking) -> dict:
    return {
        "id": b.id,
        "mode": b.mode,
        "is_free": b.is_free,
        "amount": b.amount,
        "status": b.status,
        "created_at": b.created_at.isoformat() if b.created_at else None,
        "ended_at": b.ended_at.isoformat() if b.ended_at else None,
        "ended_by": b.ended_by,
        "lawyer": {"id": b.lawyer.id, "name": b.lawyer.user.name},
        "user": {"id": b.user.id, "name": b.user.name},
    }


def message_out(m: Message, b: Booking) -> dict:
    role = "lawyer" if m.sender_id == b.lawyer.user_id else "user"
    return {
        "id": m.id,
        "sender_role": role,
        "text": m.text,
        "created_at": m.created_at.isoformat() if m.created_at else None,
    }
