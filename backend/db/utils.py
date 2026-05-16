import uuid

from db.init import get_session, User, Chat, AgentConfig
from db.security_utils import hash_password, verify_password
from db.errors import NotFoundError, ForbiddenError

from sqlalchemy.orm import Session
from functools import wraps
from typing import List, Tuple

from sqlalchemy.exc import NoResultFound, IntegrityError
from sqlalchemy import func, and_


def with_db_session(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        session = get_session()
        try:
            return func(session, *args, **kwargs)
        finally:
            session.close()
    return wrapper


def generate_thread_id() -> str:
    return uuid.uuid4().hex


def reconstruct_db_config_from_dict(db_config_dict: dict):
    """
    Reconstruct a Pydantic db_config object from a dictionary.
    
    Args:
        db_config_dict: Dictionary containing db_config with 'db_type' field
        
    Returns:
        Appropriate DB config object (SQLiteConfig, PostgresConfig, etc.)
    """
    from db.db_url_gen import (
        SQLiteConfig, PostgresConfig, MySQLConfig, 
        SQLServerConfig, OracleConfig, DatabricksConfig
    )
    
    db_config_dict_copy = db_config_dict.copy()
    db_type = db_config_dict_copy.pop('db_type')
    
    if db_type == 'sqlite':
        return SQLiteConfig(db_type='sqlite', **db_config_dict_copy)
    elif db_type == 'postgres':
        return PostgresConfig(db_type='postgres', **db_config_dict_copy)
    elif db_type == 'mysql':
        return MySQLConfig(db_type='mysql', **db_config_dict_copy)
    elif db_type == 'sqlserver':
        return SQLServerConfig(db_type='sqlserver', **db_config_dict_copy)
    elif db_type == 'oracle':
        return OracleConfig(db_type='oracle', **db_config_dict_copy)
    elif db_type == 'databricks':
        return DatabricksConfig(db_type='databricks', **db_config_dict_copy)
    else:
        raise ValueError(f"Unknown db_type: {db_type}")


@with_db_session
def register_user(session: Session, user_name: str, password: str) -> int:
    user = User(
        user_name=user_name,
        password=hash_password(password),
        role="user",
        status=1
    )
    session.add(user)
    try:
        session.commit()
        session.refresh(user)
        return user.user_id
    except IntegrityError:
        session.rollback()
        raise ValueError("Username already exists")


@with_db_session
def authenticate_user(session: Session, user_name: str, password: str) -> User:
    user = (
        session.query(User)
        .filter(User.user_name == user_name, User.status == 1)
        .one_or_none()
    )

    if not user or not verify_password(password, user.password):
        raise ValueError("Invalid username or password")

    return user


@with_db_session
def get_history(
    session: Session,
    thread_id: str
) -> List[Tuple[str, str]]:
    """
    Returns:
        [("ai", "message"), ("user", "message"), ...]
        or [] if no messages
    """

    rows = (
        session.query(Chat.message_type, Chat.message_content)
        .filter(
            Chat.thread_id == thread_id,
            Chat.status == 1
        )
        .order_by(Chat.id.asc())
        .all()
    )

    return [(r.message_type, r.message_content) for r in rows]


@with_db_session
def get_agent_config(
    session: Session,
    thread_id: str
) -> Tuple[dict, list, str]:
    """
    Returns:
        (db_config_dict, include_tables_list, system_prompt)

    Raises:
        ValueError if thread_id does not exist
    """

    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )

    if not config:
        raise ValueError(f"No agent configuration found for thread_id={thread_id}")

    return config.db_config, config.include_tables.split(","), config.system_prompt


@with_db_session
def save_agent_config(
    session: Session,
    db_config: dict,
    include_tables: str,
    system_prompt: str,
    user_id: int
) -> str:
    """
    Persists a new agent configuration and returns thread_id
    
    Args:
        db_config: Dictionary containing database configuration
        include_tables: Comma-separated string of table names
        system_prompt: System prompt for the agent
        user_id: User ID
        
    Returns:
        thread_id
    """

    thread_id = generate_thread_id()

    config = AgentConfig(
        db_config=db_config,
        include_tables=include_tables,
        system_prompt=system_prompt,
        thread_id=thread_id,
        thread_name="New Chat",
        user_id=user_id,
    )

    session.add(config)
    session.commit()

    return thread_id


@with_db_session
def update_agent_config(
    session: Session,
    thread_id: str,
    user_id: int,
    include_tables: str,
    system_prompt: str = None
) -> None:
    """
    Update include_tables for an existing agent config.
    """

    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )

    if not config:
        raise NotFoundError("Thread not found")

    if config.user_id != user_id:
        raise ForbiddenError("You do not have permission to modify this thread")

    config.include_tables = include_tables
    if system_prompt is not None:
        config.system_prompt = system_prompt
    session.commit()


@with_db_session
def get_user_threads_with_first_question(
    session: Session,
    user_id: int
) -> List[dict]:
    """
    Returns:
        [{"thread_id": ..., "thread_name": ...}, ...]
    """

    rows = (
        session.query(
            AgentConfig.thread_id,
            AgentConfig.thread_name
        )
        .filter(
            AgentConfig.user_id == user_id,
            AgentConfig.status == 1
        )
        .order_by(AgentConfig.id.desc())
        .all()
    )

    return [{"thread_id": r.thread_id, "thread_name": r.thread_name} for r in rows]


@with_db_session
def get_user_archived_threads(
    session: Session,
    user_id: int
) -> List[dict]:
    """
    Returns archived chats for a user.
    Returns:
        [{"thread_id": ..., "thread_name": ...}, ...]
    """

    rows = (
        session.query(
            AgentConfig.thread_id,
            AgentConfig.thread_name
        )
        .filter(
            AgentConfig.user_id == user_id,
            AgentConfig.status == -1
        )
        .order_by(AgentConfig.id.desc())
        .all()
    )

    return [{"thread_id": r.thread_id, "thread_name": r.thread_name} for r in rows]



@with_db_session
def save_chat_message(
    session: Session,
    thread_id: str,
    message_type: str,  # "user" | "ai"
    message_content: str,
    feedback: str | None = None,
    status: int = 1,
) -> None:
    """
    Insert a single chat message row.
    """

    chat = Chat(
        thread_id=thread_id,
        message_type=message_type,
        message_content=message_content,
        feedback=feedback,
        status=status,
    )

    session.add(chat)
    session.commit()


@with_db_session
def delete_chat(
    session: Session,
    thread_id: str,
    user_id: int,
) -> None:
    """
    Soft delete a chat thread and all associated messages.
    
    Raises:
        NotFoundError if thread_id does not exist
        ForbiddenError if user does not own the thread
    """
    
    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )
    
    if not config:
        raise NotFoundError(f"Thread not found: {thread_id}")
    
    if config.user_id != user_id:
        raise ForbiddenError("You do not have permission to delete this thread")
    
    # Soft delete the agent config
    config.status = 0
    
    # Soft delete all chat messages for this thread
    session.query(AgentConfig).filter(
        AgentConfig.thread_id == thread_id
    ).update({AgentConfig.status: 0}, synchronize_session=False)
    
    session.commit()


@with_db_session
def archive_chat(
    session: Session,
    thread_id: str,
    user_id: int,
) -> None:
    """
    Archive a chat thread (soft delete with archive intent).
    For now, this behaves the same as delete.
    
    Raises:
        NotFoundError if thread_id does not exist
        ForbiddenError if user does not own the thread
    """
    
    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )
    
    if not config:
        raise NotFoundError(f"Thread not found: {thread_id}")
    
    if config.user_id != user_id:
        raise ForbiddenError("You do not have permission to archive this thread")
    
    # Archive the agent config
    config.status = -1
    
    session.commit()


@with_db_session
def unarchive_chat(
    session: Session,
    thread_id: str,
    user_id: int,
) -> None:
    """
    Unarchive a chat thread.
    
    Raises:
        NotFoundError if thread_id does not exist
        ForbiddenError if user does not own the thread
    """
    
    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )
    
    if not config:
        raise NotFoundError(f"Thread not found: {thread_id}")
    
    if config.user_id != user_id:
        raise ForbiddenError("You do not have permission to unarchive this thread")
    
    # Unarchive the agent config
    config.status = 1
    
    session.commit()


@with_db_session
def rename_chat(
    session: Session,
    thread_id: str,
    new_name: str,
    user_id: int,
) -> None:
    """
    Rename a chat thread.
    
    Raises:
        NotFoundError if thread_id does not exist
        ForbiddenError if user does not own the thread
        ValueError if new_name is empty or invalid
    """
    
    if not new_name or not new_name.strip():
        raise ValueError("Chat name cannot be empty")
    
    if len(new_name) > 128:
        raise ValueError("Chat name must not exceed 128 characters")
    
    config = (
        session.query(AgentConfig)
        .filter(AgentConfig.thread_id == thread_id)
        .one_or_none()
    )
    
    if not config:
        raise NotFoundError(f"Thread not found: {thread_id}")
    
    if config.user_id != user_id:
        raise ForbiddenError("You do not have permission to rename this thread")
    
    config.thread_name = new_name.strip()
    session.commit()


if __name__ == "__main__":
    engine, SessionLocal = init_database(DB_URL)

    with SessionLocal() as session:
        thread_id = save_agent_config(
            session,
            db_url="postgresql://...",
            include_tables="users,chats,orders",
            user_id=1
        )

        history = get_history(session, thread_id)
        db_url, tables = get_agent_config(session, thread_id)
