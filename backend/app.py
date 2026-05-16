import sqlalchemy.exc
import logging

from fastapi import Security, Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.responses import JSONResponse
from sqlalchemy.engine import URL
from pydantic import BaseModel, Field
from typing import Optional, Literal, Union, Dict, List, Tuple

from agent.database import get_sqldb_object_from_uri
from db.db_url_gen import build_sqlalchemy_url
from db.security_utils import verify_auth_token, create_auth_token
from db.init import init_db
from db.errors import NotFoundError, ForbiddenError
from db.utils import (
    register_user,
    authenticate_user,
    get_history,
    get_agent_config,
    save_agent_config,
    update_agent_config,
    get_user_threads_with_first_question,
    get_user_archived_threads,
    delete_chat,
    archive_chat,
    unarchive_chat,
    rename_chat,
    reconstruct_db_config_from_dict
)
from main import invoke_agent


logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO,
    datefmt='%Y-%m-%d %H:%M:%S'
)

logger = logging.getLogger(__name__)


security_scheme = HTTPBearer()
app = FastAPI(title="Database Agent API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "status": "error",
            "message": exc.detail
        }
    )

@app.on_event("startup")
async def startup():
    init_db()


class BaseDBConfig(BaseModel):
    db_type: str


class SQLiteConfig(BaseDBConfig):
    db_type: Literal["sqlite"] = "sqlite"
    database: str = Field(..., description="Path or :memory:")


class PostgresConfig(BaseDBConfig):
    db_type: Literal["postgres"] = "postgres"
    username: str
    password: str
    host: str
    port: int = 5432
    database: str
    query: Optional[Dict[str, str]] = None


class MySQLConfig(BaseDBConfig):
    db_type: Literal["mysql"] = "mysql"
    username: str
    password: str
    host: str
    port: int = 3306
    database: str
    query: Optional[Dict[str, str]] = None


class SQLServerConfig(BaseDBConfig):
    db_type: Literal["sqlserver"] = "sqlserver"
    username: str
    password: str
    host: str
    port: int = 1433
    database: str
    driver: str = "ODBC Driver 18 for SQL Server"
    query: Optional[Dict[str, str]] = None


class OracleConfig(BaseDBConfig):
    db_type: Literal["oracle"] = "oracle"
    username: str
    password: str
    host: str
    port: int = 1521
    service_name: str


class DatabricksConfig(BaseDBConfig):
    db_type: Literal["databricks"] = "databricks"
    token: str
    host: str
    http_path: str


DBConfig = Union[
    SQLiteConfig,
    PostgresConfig,
    MySQLConfig,
    SQLServerConfig,
    OracleConfig,
    DatabricksConfig,
]


class RegisterRequest(BaseModel):
    user_name: str
    password: str

class LoginRequest(BaseModel):
    user_name: str
    password: str

class TokenResponse(BaseModel):
    auth_token: str

class DBConfigPayload(BaseModel):
    db_config: DBConfig

class AgentConfigCreate(BaseModel):
    db_config: DBConfig
    include_tables: str
    save_config: bool
    system_prompt: Optional[str] = None

class AgentUpdateConfig(BaseModel):
    include_tables: str
    system_prompt: Optional[str] = None

class AgentConfigResponse(BaseModel):
    agent_db_url: str
    include_tables: str

class HistoryResponse(BaseModel):
    history: List[Tuple[str, str]]

class InvokeAgentRequest(BaseModel):
    user_input: str
    thread_id: Optional[str] = None

class InvokeAgentResponse(BaseModel):
    thread_id: str
    response: str

class DeleteChatRequest(BaseModel):
    thread_id: str

class ArchiveChatRequest(BaseModel):
    thread_id: str

class RenameChatRequest(BaseModel):
    thread_id: str
    new_name: str

def success_response(message: str, data: dict = None):
    return JSONResponse(
        status_code=200,
        content={
            "status": "success",
            "message": message,
            "data": data or {}
        }
    )

def error_response(message: str, status_code: int = 500):
    return JSONResponse(
        status_code=status_code,
        content={
            "status": "error",
            "message": message
        }
    )

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Security(security_scheme)
) -> int:
    try:
        if not credentials:
            raise HTTPException(
                status_code=401,
                detail="Missing authentication credentials"
            )
        token = credentials.credentials
        payload = verify_auth_token(token)
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(
                status_code=401,
                detail="Invalid token payload"
            )
        return user_id
    except HTTPException:
        raise
    except ValueError as e:
        # Catches ExpiredSignatureError and other ValueError exceptions from verify_auth_token
        logger.warning(f"Token verification failed: {str(e)}")
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )
    except Exception as e:
        logger.error(f"Unexpected error in token verification: {str(e)}")
        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )

@app.post("/register")
async def register(payload: RegisterRequest):
    try:
        user_id = register_user(payload.user_name, payload.password)
        return success_response("User registered successfully", {"user_id": user_id})
    except ValueError as e:
        return error_response(str(e), 400)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/login")
async def login(payload: LoginRequest):
    try:
        user = authenticate_user(payload.user_name, payload.password)
        token = create_auth_token(user.user_id)
        return success_response("Login successful", {"auth_token": token})
    except ValueError as e:
        return error_response(str(e), 401)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/get-db-tables")
async def get_tables_from_db_url(
    payload: DBConfigPayload,
    user_id: int = Depends(get_current_user)
):
    try:
        logger.info(f"get_tables_from_db_url: {payload}")
        url = build_sqlalchemy_url(payload.db_config)
        logger.info(f"SQLAlchemy compatable url: {url}")
        db, tables, system_prompt = await get_sqldb_object_from_uri(url)
        return success_response("Fetched database tables successfully", {"all_tables": tables})
    except Exception as e:
        return error_response("Error while fetching tables from database"+ str(e), 500)

@app.post("/agent-config")
async def create_agent_config(
    payload: AgentConfigCreate,
    user_id: int = Depends(get_current_user)
):
    try:
        logger.info(f"create_agent_config - Received payload: db_type={payload.db_config.db_type}, include_tables={payload.include_tables}, save_config={payload.save_config}")
        url = build_sqlalchemy_url(payload.db_config)
        logger.info(f"create_agent_config - SQLAlchemy URL built successfully")
        db, tables, system_prompt = await get_sqldb_object_from_uri(url)
        logger.info(f"create_agent_config - Database connection successful, found {len(tables)} tables")
        if payload.save_config:
            # Use provided system prompt or default if empty
            final_system_prompt = payload.system_prompt if payload.system_prompt else system_prompt
            
            # Convert Pydantic model to dict for storage
            db_config_dict = payload.db_config.model_dump()
            
            thread_id = save_agent_config(
                db_config_dict,
                payload.include_tables,
                final_system_prompt,
                user_id,
            )
            return success_response("Agent config created", {"thread_id": thread_id, "tables": tables})
        
        return success_response("Agent config created", {"all_tables": tables})
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.put("/agent-config/{thread_id}")
async def update_agent_config_endpoint(
    thread_id: str,
    payload: AgentUpdateConfig,
    user_id: int = Depends(get_current_user)
):
    try:
        logger.info(f"update_agent_config - thread_id={thread_id}, include_tables={payload.include_tables}")
        update_agent_config(
            thread_id=thread_id,
            user_id=user_id,
            include_tables=payload.include_tables,
            system_prompt=payload.system_prompt
        )
        logger.info(f"update_agent_config - Successfully updated thread {thread_id}")
        return success_response("Agent config updated", {})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.get("/agent-config/{thread_id}")
async def read_agent_config(
    thread_id: str,
    user_id: int = Depends(get_current_user)
):
    try:
        db_config_dict, include_tables, system_prompt = get_agent_config(thread_id)
        logger.info(f"read_agent_config - Retrieved db_config for thread {thread_id}, db_type={db_config_dict.get('db_type')}")
        
        # Reconstruct db_config object from dict
        db_config = reconstruct_db_config_from_dict(db_config_dict)
        url = build_sqlalchemy_url(db_config)
        db, all_tables, default_system_prompt = await get_sqldb_object_from_uri(url)

        # Extract database name from config
        db_name = db_config_dict.get('database', 'Database')
        if db_config_dict.get('db_type') == 'oracle':
            db_name = db_config_dict.get('service_name', 'Database')

        return success_response("Agent config fetched", {
            "db_name": db_name,
            "selected_tables": include_tables,
            "system_prompt": system_prompt,
            "all_tables": all_tables
        })
    except ValueError as e:
        return error_response(str(e), 404)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.get("/user/chats")
async def get_user_chats(user_id: int = Depends(get_current_user)):
    try:
        chats = get_user_threads_with_first_question(user_id)
        return success_response("User chats fetched", {"chats": chats})
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.get("/user/archived-chats")
async def get_user_archived_chats(user_id: int = Depends(get_current_user)):
    try:
        chats = get_user_archived_threads(user_id)
        return success_response("User archived chats fetched", {"chats": chats})
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.get("/history/{thread_id}")
async def read_history(
    thread_id: str,
    user_id: int = Depends(get_current_user)
):
    try:
        history = get_history(thread_id)
        return success_response("History fetched", {"history": history})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/agent/invoke")
async def invoke_agent_endpoint(
    payload: InvokeAgentRequest,
    user_id: int = Depends(get_current_user),
):
    try:
        thread_id, response = await invoke_agent(
            user_input=payload.user_input,
            thread_id=payload.thread_id,
        )
        return success_response("Agent invoked successfully", {"thread_id": thread_id, "response": response})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("LLM or internal error: " + str(e), 500)

@app.post("/user/chats/delete")
async def delete_chat_endpoint(
    payload: DeleteChatRequest,
    user_id: int = Depends(get_current_user),
):
    try:
        delete_chat(thread_id=payload.thread_id, user_id=user_id)
        return success_response("Chat deleted successfully", {})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/user/chats/archive")
async def archive_chat_endpoint(
    payload: ArchiveChatRequest,
    user_id: int = Depends(get_current_user),
):
    try:
        archive_chat(thread_id=payload.thread_id, user_id=user_id)
        return success_response("Chat archived successfully", {})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/user/chats/unarchive")
async def unarchive_chat_endpoint(
    payload: ArchiveChatRequest,
    user_id: int = Depends(get_current_user),
):
    try:
        unarchive_chat(thread_id=payload.thread_id, user_id=user_id)
        return success_response("Chat unarchived successfully", {})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)

@app.post("/user/chats/rename")
async def rename_chat_endpoint(
    payload: RenameChatRequest,
    user_id: int = Depends(get_current_user),
):
    try:
        rename_chat(thread_id=payload.thread_id, new_name=payload.new_name, user_id=user_id)
        return success_response("Chat renamed successfully", {})
    except NotFoundError as e:
        return error_response(str(e), 404)
    except ForbiddenError as e:
        return error_response(str(e), 403)
    except ValueError as e:
        return error_response(str(e), 400)
    except sqlalchemy.exc.SQLAlchemyError as e:
        return error_response("Database error: " + str(e), 500)
    except Exception as e:
        return error_response("Unexpected error: " + str(e), 500)



if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=False)