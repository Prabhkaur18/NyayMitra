import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from db import Base, engine  # noqa: E402
import models  # noqa: E402,F401
from routes_auth import router as auth_router  # noqa: E402
from routes_bookings import router as bookings_router  # noqa: E402
from routes_disha import router as disha_router  # noqa: E402
from routes_lawyers import router as lawyers_router  # noqa: E402


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        Base.metadata.create_all(engine)
    except Exception as exc:
        print("create_all skipped:", repr(exc)[:200])
    yield


app = FastAPI(title="NyayMitra API", lifespan=lifespan)

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(lawyers_router)
app.include_router(disha_router)
app.include_router(bookings_router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
