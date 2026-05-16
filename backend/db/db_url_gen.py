from typing import Optional, Literal, Union, Dict
from pydantic import BaseModel, Field
from sqlalchemy.engine import URL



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


def build_sqlalchemy_url(config: DBConfig) -> str:
    if config.db_type == "sqlite":
        url = URL.create(
            drivername="sqlite",
            database=config.database,
        )

    elif config.db_type == "postgres":
        url = URL.create(
            drivername="postgresql+psycopg2",
            username=config.username,
            password=config.password,
            host=config.host,
            port=config.port,
            database=config.database,
            query=config.query,
        )

    elif config.db_type == "mysql":
        url = URL.create(
            drivername="mysql+pymysql",
            username=config.username,
            password=config.password,
            host=config.host,
            port=config.port,
            database=config.database,
            query=config.query,
        )

    elif config.db_type == "sqlserver":
        query = {"driver": config.driver}
        if config.query:
            query.update(config.query)

        url = URL.create(
            drivername="mssql+pyodbc",
            username=config.username,
            password=config.password,
            host=config.host,
            port=config.port,
            database=config.database,
            query=query,
        )

    elif config.db_type == "oracle":
        url = URL.create(
            drivername="oracle+cx_oracle",
            username=config.username,
            password=config.password,
            host=config.host,
            port=config.port,
            query={"service_name": config.service_name},
        )

    elif config.db_type == "databricks":
        url = URL.create(
            drivername="databricks",
            username="token",
            password=config.token,
            host=config.host,
            query={"http_path": config.http_path},
        )

    else:
        raise ValueError(f"Unsupported db_type: {config.db_type}")

    # return str(url)
    return url



if __name__ == "__main__":
    from langchain_community.utilities.sql_database import SQLDatabase

    config = PostgresConfig(
        username="app_user",
        password="p@ss:word/123",
        host="localhost",
        database="app_db",
    )

    url = build_sqlalchemy_url(config)

    db = SQLDatabase.from_uri(url)
