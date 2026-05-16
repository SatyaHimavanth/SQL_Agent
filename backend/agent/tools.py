import sys

from agent.logger import logging
from agent.llms import model

from langchain_community.agent_toolkits import SQLDatabaseToolkit
from langchain_community.utilities import SQLDatabase
from langchain_core.language_models import BaseChatModel


logger = logging.getLogger(__name__)

async def get_tools(db: SQLDatabase, llm: BaseChatModel = None):
    if not llm:
        logger.info("Using default model from llms.py")
        llm = model

    tools = []
    try:
        logger.info("Create the tools...")
        toolkit = SQLDatabaseToolkit(db=db, llm=llm)

        tools = toolkit.get_tools()
        logger.info("List of tools used in agent:")
        for tool in tools:
            logger.info(f"{tool.name}: {tool.description}\n")
            
    except Exception as e:
        logger.error("Error occured while initializing tools!")
        logger.error(f"Error: {e}")
        raise RuntimeError(f"Failed to initialize tools: {e}") from e

    return tools