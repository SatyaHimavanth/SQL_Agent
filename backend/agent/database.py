import os
import asyncio

from concurrent.futures import ThreadPoolExecutor
from typing import List
from agent.logger import logging

from sqlalchemy import create_engine, event
from langchain_community.utilities import SQLDatabase


logger = logging.getLogger(__name__)

SAMPLE_ROWS = int(os.getenv("SAMPLE_ROWS", "3"))


async def get_sqldb_object_from_uri(
    database_uri: str, 
    include_tables: List[str] | None = None
) -> tuple[SQLDatabase, List[str]]:
    try:
        from agent.prompts import SYSTEM_PROMPT
        logger.info("Connecting to Database using uri...")
        
        loop = asyncio.get_event_loop()
        
        # First connection to get all tables
        db = await loop.run_in_executor(
            None,  # Use default thread pool
            SQLDatabase.from_uri,
            database_uri
        )

        # Generating System prompt
        logger.info("Generating system prompt...")
        SYSTEM_PROMPT = SYSTEM_PROMPT.format(
            dialect=db.dialect,
            top_k=5,
        )
        
        logger.info("Fetching all available tables...")
        tables = await loop.run_in_executor(
            None,
            db.get_usable_table_names
        )
        
        logger.info(f"Successfully connected. Found tables: {tables}")
        
        # If include_tables specified, recreate db with filtered tables
        if include_tables:
            logger.info(f"Filtering to tables: {include_tables}")
            db = await loop.run_in_executor(
                None,
                lambda: SQLDatabase.from_uri(
                    database_uri=database_uri,
                    include_tables=include_tables,
                    sample_rows_in_table_info=SAMPLE_ROWS
                )
            )
        
        return db, tables, SYSTEM_PROMPT
        
    except Exception as e:
        logger.error("Error occurred while creating database object!")
        logger.error(f"Error: {e}")
        raise

if __name__ == "__main__":
    db, tables = asyncio.run(get_sqldb_object_from_uri("sqlite:///Chinook.db"))
    print(f"All tables: {tables}")
    
    # Test with specific tables
    db_filtered, all_tables = asyncio.run(
        get_sqldb_object_from_uri(
            "sqlite:///Chinook.db",
            include_tables=[]
        )
    )
    print(f"Filtered db tables: {db_filtered.get_usable_table_names()}")



# # Optional: Add connection event listener
# @event.listens_for(engine, "connect")
# def receive_connect(dbapi_conn, connection_record):
#     dbapi_conn.ping(reconnect=True)  # Ping connection to keep alive


# async def get_sqldb_object_from_engine(database_url: str):
#     engine = create_engine(
#         database_url,
#         echo=False,                    # Set to True for SQL logging
#         pool_size=10,                  # Connection pool size
#         max_overflow=20,               # Max overflow connections
#         pool_recycle=3600              # Recycle connections after 1 hour
#     )

#     db = SQLDatabase.from_engine(
#         engine,
#         include_tables=["customers", "orders"],
#         sample_rows_in_table_info=2
#     )

#     return db



# def example():
#     db = SQLDatabase.from_uri(
#         "mysql+pymysql://username@servername:password@servername.mysql.database.azure.com:3306/database_name"
#     )

#     # Step 2: Get and print ALL available tables
#     all_tables = db.get_usable_table_names()
#     print("All available tables:")
#     print(all_tables)

#     # Step 3: Initialize with only specific tables
#     selected_tables = ["customers", "orders", "products"]  # Pick the ones you want
#     db_filtered = SQLDatabase.from_uri(
#         "sqlite:///your_database.db",
#         include_tables=selected_tables,
#         sample_rows_in_table_info=2,
#     )

#     # Verify it worked
#     print("\nSelected tables:")
#     print(db_filtered.get_usable_table_names())
