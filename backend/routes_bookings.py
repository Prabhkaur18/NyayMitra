import asyncio
from datetime import datetime, timezone
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from auth import current_user, decode_token
from db import SessionLocal, get_db
from models import Booking, Lawyer, Message, User
from serializers import booking_out, message_out

router = APIRouter(prefix="/api", tags=["bookings"])


SAMPLE_REPLY = (
    "Thanks for reaching out. This is a sample lawyer profile, so this reply is automatic. "
    "On the real platform, the advocate would reply to you here in this chat."
)


def add_sample_reply(db: Session, b: Booking, sender_id: int) -> None:
    """Sample lawyers are fictional, so the first user message gets one automatic, clearly labelled reply."""
    if not b.lawyer.is_sample or sender_id == b.lawyer.user_id:
        return
    already = db.query(Message).filter(Message.booking_id == b.id, Message.sender_id == b.lawyer.user_id).first()
    if not already:
        db.add(Message(booking_id=b.id, sender_id=b.lawyer.user_id, text=SAMPLE_REPLY))
        db.commit()


class BookingIn(BaseModel):
    lawyer_id: int
    mode: Literal["chat", "call"] = "chat"


class MessageIn(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


def can_access(b: Optional[Booking], user: Optional[User]) -> bool:
    if not b or not user:
        return False
    if b.user_id == user.id:
        return True
    return user.lawyer is not None and user.lawyer.id == b.lawyer_id


def load_booking(db: Session, booking_id: int, user: User) -> Booking:
    b = db.get(Booking, booking_id)
    if not can_access(b, user):
        raise HTTPException(status_code=404, detail="Consultation not found")
    return b


@router.post("/bookings", status_code=201)
def create_booking(body: BookingIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if user.role != "user":
        raise HTTPException(status_code=403, detail="Only users can book consultations")
    lawyer = db.get(Lawyer, body.lawyer_id)
    if not lawyer or not lawyer.verified:
        raise HTTPException(status_code=404, detail="Lawyer not found")
    # First chat is free, once per account. Calls and later chats use the lawyer's fee.
    free = body.mode == "chat" and not user.free_chat_used
    booking = Booking(
        user_id=user.id,
        lawyer_id=lawyer.id,
        mode=body.mode,
        is_free=free,
        amount=0 if free else lawyer.fee,  # payment is simulated in this demo
    )
    if free:
        user.free_chat_used = True
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking_out(booking)


@router.get("/bookings")
def my_bookings(user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = db.query(Booking)
    if user.lawyer:
        query = query.filter(Booking.lawyer_id == user.lawyer.id)
    else:
        query = query.filter(Booking.user_id == user.id)
    return [booking_out(b) for b in query.order_by(Booking.id.desc()).limit(50).all()]


@router.get("/bookings/{booking_id}")
def get_booking(booking_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return booking_out(load_booking(db, booking_id, user))


@router.post("/bookings/{booking_id}/end")
def end_booking(booking_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    b = load_booking(db, booking_id, user)
    if b.status != "ended":
        b.status = "ended"
        b.ended_at = datetime.now(timezone.utc)
        b.ended_by = "lawyer" if user.lawyer else "user"
        db.commit()
    return booking_out(b)


@router.get("/bookings/{booking_id}/messages")
def list_messages(
    booking_id: int,
    after: int = Query(default=0, ge=0),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    b = load_booking(db, booking_id, user)
    rows = db.query(Message).filter(Message.booking_id == b.id, Message.id > after).order_by(Message.id).all()
    return {"status": b.status, "messages": [message_out(m, b) for m in rows]}


@router.post("/bookings/{booking_id}/messages", status_code=201)
def send_message(booking_id: int, body: MessageIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    b = load_booking(db, booking_id, user)
    if b.status != "active":
        raise HTTPException(status_code=409, detail="This chat has ended")
    m = Message(booking_id=b.id, sender_id=user.id, text=body.text.strip())
    db.add(m)
    db.commit()
    db.refresh(m)
    add_sample_reply(db, b, user.id)
    return message_out(m, b)


# ---- live chat over WebSocket -------------------------------------------------
# Every message is saved to the database and each connection polls for new ones, so
# it works even when the two people are connected to different serverless instances.


def _check_access(booking_id: int, user_id: Optional[int]) -> bool:
    if not user_id:
        return False
    with SessionLocal() as db:
        return can_access(db.get(Booking, booking_id), db.get(User, user_id))


def _save(booking_id: int, user_id: int, text: str) -> bool:
    with SessionLocal() as db:
        b = db.get(Booking, booking_id)
        if not b or b.status != "active":
            return False
        db.add(Message(booking_id=booking_id, sender_id=user_id, text=text[:2000]))
        db.commit()
        add_sample_reply(db, b, user_id)
        return True


def _fetch(booking_id: int, after: int):
    with SessionLocal() as db:
        b = db.get(Booking, booking_id)
        rows = db.query(Message).filter(Message.booking_id == booking_id, Message.id > after).order_by(Message.id).all()
        return [message_out(m, b) for m in rows], b.status


@router.websocket("/ws/bookings/{booking_id}")
async def chat_socket(ws: WebSocket, booking_id: int, token: str = ""):
    await ws.accept()
    user_id = decode_token(token)
    if not await run_in_threadpool(_check_access, booking_id, user_id):
        await ws.close(code=4403)
        return
    state = {"last": 0, "ended": False}
    lock = asyncio.Lock()

    async def push():
        async with lock:
            messages, status = await run_in_threadpool(_fetch, booking_id, state["last"])
            for m in messages:
                await ws.send_json({"type": "message", "message": m})
                state["last"] = m["id"]
            if status == "ended" and not state["ended"]:
                state["ended"] = True
                await ws.send_json({"type": "ended"})

    async def poll():
        try:
            while True:
                await push()
                await asyncio.sleep(1.5)
        except Exception:
            return

    task = asyncio.create_task(poll())
    try:
        while True:
            text = (await ws.receive_text()).strip()
            if not text:
                continue
            ok = await run_in_threadpool(_save, booking_id, user_id, text)
            if not ok:
                await ws.send_json({"type": "error", "error": "This chat has ended"})
            await push()
    except WebSocketDisconnect:
        pass
    finally:
        task.cancel()
