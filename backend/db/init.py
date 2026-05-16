import os

from dotenv import load_dotenv
load_dotenv()

from db.logger import logging

from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Text,
    ForeignKey,
    Index,
    JSON
)
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.engine import Engine

from typing import Optional


logger = logging.getLogger(__name__)

_engine: Optional[Engine] = None
_SessionLocal: Optional[sessionmaker] = None
_DB_URL: Optional[str] = None

Base = declarative_base()



class AgentConfig(Base):
    __tablename__ = "agent_configs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    db_config = Column(JSON, nullable=False)  # Stores db_config as JSON dict
    system_prompt = Column(String(), nullable=False)
    include_tables = Column(String(512), nullable=False)  # comma-separated
    thread_id = Column(String(128), nullable=False, index=True)
    thread_name = Column(String(128), default="New Chat", nullable=False)
    user_id = Column(Integer, ForeignKey("users.user_id"), nullable=False)
    status = Column(Integer, default=1, nullable=False)  # 1=active, 0=soft delete, -1 archive

    __table_args__ = (
        Index("idx_agent_configs_thread_user", "thread_id", "user_id"),
    )


class Chat(Base):
    __tablename__ = "chats"

    id = Column(Integer, primary_key=True, autoincrement=True)
    thread_id = Column(String(128), nullable=False, index=True)
    message_type = Column(String(16), nullable=False)  # "ai" | "user"
    message_content = Column(Text, nullable=False)
    feedback = Column(Text, nullable=True)
    status = Column(Integer, default=1, nullable=False)  # 1=active, 0=soft delete, -1 archive

    __table_args__ = (
        Index("idx_chats_thread_status", "thread_id", "status"),
    )


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, autoincrement=True)
    user_name = Column(String(128), unique=True, nullable=False)
    password = Column(String(256), nullable=False)
    role = Column(String(64), nullable=False)
    status = Column(Integer, default=1, nullable=False)  # 1=active, 0=soft delete




def init_database(db_url: str) -> tuple[Engine, sessionmaker]:
    """
    Initialize database and create tables if they don't exist.

    Works with:
    - Any SQLAlchemy-supported backend
    """

    engine = create_engine(
        db_url,
        pool_pre_ping=True,
        future=True,
    )

    Base.metadata.create_all(engine)

    SessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
        future=True,
    )

    return engine, SessionLocal



def init_db() -> None:
    """
    Explicit initialization (recommended at app startup)
    """
    global _engine, _SessionLocal, _DB_URL

    if _engine is not None:
        return

    _DB_URL = os.getenv("DATABASE_URL", "")
    if not _DB_URL:
        logger.error("No database url provided in .env to store conversations!!!")
        
    _engine = create_engine(
        _DB_URL,
        pool_pre_ping=True,
        future=True,
    )

    _SessionLocal = sessionmaker(
        bind=_engine,
        autoflush=False,
        autocommit=False,
        future=True,
    )

    Base.metadata.create_all(_engine)


def get_session(db_url: Optional[str] = None):
    """
    Returns a new Session.
    Falls back to lazy initialization if needed.
    """

    global _engine, _SessionLocal, _DB_URL

    # Fast path: already initialized
    if _SessionLocal is not None:
        return _SessionLocal()

    # Fallback path: lazy init
    if db_url is None and _DB_URL is None:
        raise RuntimeError(
            "Database not initialized and no db_url provided."
        )

    init_db(db_url or _DB_URL)
    return _SessionLocal()



if __name__ == "__main__":
    _DB_URL = os.getenv("DATABASE_URL", "")
    if _DB_URL:
        try:
            logger.info("Creating chat tables...")
            init_database(_DB_URL)
            logger.info("Database created successfully.")
        except Exception as e:
            logger.error("Error occured while creating tables!!!")
            logger.error(f"Error; {e}")
    else:
        logger.error("No database url provided in .env to store conversations!!!")
