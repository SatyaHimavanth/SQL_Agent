import os
import logging
from typing import List

from uuid import uuid4

from agent.llms import model
from agent.database import get_sqldb_object_from_uri
from agent.tools import get_tools
from db.utils import (
    get_history, 
    get_agent_config, 
    save_agent_config, 
    save_chat_message,
    reconstruct_db_config_from_dict
)
from db.db_url_gen import build_sqlalchemy_url

from langchain_core.messages import (
    SystemMessage, AIMessage, HumanMessage, ToolMessage
)
from langgraph.graph.state import CompiledStateGraph
from langchain.agents.middleware.types import (
    AgentState,
    ResponseT,
    _InputAgentState,
    _OutputAgentState,
)
from langgraph.typing import ContextT

from langchain.agents import create_agent


logging.basicConfig(
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    level=logging.INFO,
    datefmt='%Y-%m-%d %H:%M:%S'
)

logger = logging.getLogger(__name__)


async def create_sql_agent(
    database_url: str,
    include_tables: List[str] | None = None,
    system_prompt: str | None = None
) -> CompiledStateGraph[
    AgentState[ResponseT], ContextT, _InputAgentState, _OutputAgentState[ResponseT]
]:
    logger.info("Creating database object...")
    db, tables, default_system_prompt = await get_sqldb_object_from_uri(database_url, include_tables)

    logger.info("Getting agent tools...")
    tools = await get_tools(db, model)

    if not system_prompt:
        system_prompt = default_system_prompt
    try:
        logger.info("Initializing agent...")
        return create_agent(
            model,
            tools,
            system_prompt=system_prompt,
        )
    except Exception as e:
        logger.error("Error occured while initializing SQL agent!")
        logger.error(f"Error: {e}")
        raise


async def save_conversation(thread_id: str, user_input: str, final_response: str):
    save_chat_message(
        thread_id=thread_id,
        message_type="user",
        message_content=user_input,
    )

    save_chat_message(
        thread_id=thread_id,
        message_type="ai",
        message_content=final_response,
    )

async def invoke_agent(user_input: str, thread_id: str | None):
    # Check if thread_id is provided
    if not thread_id:
        thread_id = str(uuid4())

    # check if thread_id exists in db and get configuration
    chat_history = get_history(thread_id)
    db_config_dict, include_tables, system_prompt = get_agent_config(thread_id)
    
    # Reconstruct db_config object from dict and build SQLAlchemy URL
    db_config = reconstruct_db_config_from_dict(db_config_dict)
    database_url = build_sqlalchemy_url(db_config)

    agent = await create_sql_agent(database_url, include_tables, system_prompt)

    chat_history.append(("user", user_input))
    messages = {"messages": chat_history}
    async for event in agent.astream(messages, stream_mode="values"):
        message = event["messages"][-1]

        if isinstance(message, AIMessage):
            if message.tool_calls:
                logger.info(f"{thread_id} agent tool call: {message.tool_calls}")
            elif message.content:
                logger.info(f"{thread_id} agent ai message: {message.content}")
                await save_conversation(thread_id, user_input, message.content)
                return thread_id, message.content
        if isinstance(message, ToolMessage):
            logger.info(f"{thread_id} agent tool response: {message.content}")


