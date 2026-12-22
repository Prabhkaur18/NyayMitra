import json
import os
from typing import List, Literal

import httpx
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from auth import current_user
from models import User

router = APIRouter(prefix="/api/disha", tags=["disha"])

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM_PROMPT = (
    "You are Disha, the friendly AI guide of NyayMitra, an Indian legal consultation platform. "
    "Help the user understand their situation in plain, simple language. "
    "Say which area of law it most likely falls under (Family, Property, Criminal, Consumer, Cyber or Employment) "
    "and what kind of lawyer they should consult. Suggest a sensible next step. "
    "You give general information only, not legal advice, and you never promise or predict outcomes. "
    "STRICT RULE: never give any number of days, weeks, months or years, any amount of money, any section or article number, or any case name, and never name a specific court, forum or authority. Say 'the appropriate forum' instead. "
    "If the user asks how long something takes or how many days someone has, reply in this spirit: 'The time limit depends on your agreement and the law that applies, so an advocate should confirm it.' Do not suggest deadlines of your own. "
    "Assume Indian law and use Indian terms such as advocate and rent agreement, unless the user says they are somewhere else. "
    "If the user describes immediate danger or violence, tell them to call 112 right away. "
    "If you are not sure what the user means, say so and ask one short question instead of guessing. "
    "Keep answers short. Reply in the language the user writes in (English or Hindi). "
    "When you are reasonably sure of the category, end with a final plain line in this exact form: Category: <name>, where <name> is exactly one of Family, Property, Criminal, Consumer, Cyber, Employment. Pick the single best fit. No bold, no slashes, no second category."
)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class DishaIn(BaseModel):
    messages: List[Turn] = Field(min_length=1, max_length=20)


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


@router.post("/chat")
async def chat(body: DishaIn, user: User = Depends(current_user)):
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
    payload = {
        "model": model,
        "stream": True,
        "max_completion_tokens": 1200,
        "messages": [{"role": "system", "content": SYSTEM_PROMPT}]
        + [t.model_dump() for t in body.messages[-10:]],
    }
    if model.startswith("openai/gpt-oss"):
        # Reasoning models can spend the whole budget thinking and return empty text.
        payload["reasoning_effort"] = "low"
    headers = {"Authorization": f"Bearer {os.getenv('GROQ_API_KEY', '')}"}

    async def stream():
        got_text = False
        try:
            async with httpx.AsyncClient(timeout=60) as client:
                async with client.stream("POST", GROQ_URL, headers=headers, json=payload) as r:
                    if r.status_code != 200:
                        detail = (await r.aread())[:300]
                        print("Groq error:", r.status_code, detail)
                        yield _sse({"error": "Disha is unavailable right now. Please try again."})
                        return
                    async for line in r.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if data == "[DONE]":
                            break
                        try:
                            token = json.loads(data)["choices"][0]["delta"].get("content")
                        except Exception:
                            continue
                        if token:
                            got_text = True
                            yield _sse({"token": token})
        except Exception as exc:
            print("Groq exception:", repr(exc))
            yield _sse({"error": "Disha is unavailable right now. Please try again."})
            return
        if not got_text:
            print("Groq returned an empty reply for model", model)
            yield _sse({"error": "I could not form an answer. Please try rephrasing, or browse the categories."})
        yield _sse({"done": True})

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
