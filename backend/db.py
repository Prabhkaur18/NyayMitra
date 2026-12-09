import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy.pool import NullPool

load_dotenv()


def _database_url() -> str:
    url = os.getenv("DATABASE_URL") or "sqlite:///./nyaymitra.db"
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


URL = _database_url()
IS_SQLITE = URL.startswith("sqlite")

_kwargs = {"pool_pre_ping": True}
if IS_SQLITE:
    _kwargs["connect_args"] = {"check_same_thread": False}
else:
    # Serverless functions: open and close a connection per request.
    _kwargs["poolclass"] = NullPool

engine = create_engine(URL, **_kwargs)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
