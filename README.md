
# SQL Agent

Chat with your database using natural language. SQL Agent lets you connect to popular databases (Postgres, MySQL, SQLite, SQL Server, Oracle, and Databricks), choose which tables the agent can access, and provide a custom system prompt that defines the agent's behavior. You can edit configurations at any time, rename or archive chats, and switch between light/dark themes.

## Features

- Connect to Postgres, MySQL, SQLite, SQL Server, Oracle, and Databricks.
- Select which tables the agent can access (table-level visibility control).
- Provide a custom system prompt per agent (or use the built-in default prompt).
- Edit configuration anytime to restrict tables or update the system prompt.
- Chat features: rename chats, archive/unarchive chats, and delete conversations.
- UI: light and dark mode support for comfortable usage.

## Quick Start (minimal)

Follow the steps below to run the app locally.

### Backend

1. Open a terminal and change to the backend folder:

	```bash
	cd backend
	```

2. (Recommended) Create and activate a virtual environment:

	- macOS / Linux:

	  ```bash
	  python -m venv .venv
	  source .venv/bin/activate
	  ```

	- Windows (PowerShell):

	  ```powershell
	  python -m venv .venv
	  .\.venv\Scripts\Activate.ps1
	  ```

3. Install Python dependencies:

	```bash
	pip install --upgrade pip
	pip install .
	```

4. If `uv` is available, run it to create a virtual environment and install required Python dependencies:

	```bash
	uv sync
	```

	Note: `uv sync` creates the `.venv` and installs dependencies — it does not migrate or sync the database.

5. Create or update your environment file. From the `backend/` folder copy the example:

	- macOS / Linux:

	  ```bash
	  cp .env.example .env
	  ```

	- Windows (cmd):

	  ```cmd
	  copy .env.example .env
	  ```

	Then open `backend/.env` and update values (see the `.env` section below).

6. Start the backend API:

	```bash
	uv run app.py
	```

	If `uv` is not available, use `uvicorn` directly:

	```bash
	python -m uvicorn app:app --reload --host 0.0.0.0 --port 8000
	```

The backend exposes the FastAPI endpoints used by the frontend.

### Frontend

1. Open a new terminal and change to the frontend folder:

	```bash
	cd frontend
	```

2. Install dependencies and start the dev server:

	```bash
	npm install
	npm run dev
	```

The frontend (Vite) will print the local dev URL (commonly `http://localhost:5173`). Open that in your browser.

## .env (create and update)

The `backend` folder includes a `.env.example` file. Copy it to `.env` and update the following important keys:

- `DATABASE_URL` — SQLAlchemy-compatible connection string (e.g. `postgresql://user:pass@localhost:5432/sql_agents` or `sqlite:///./data.db`).
- `SECRET_KEY` — secret key used to sign tokens.
- `ACCESS_TOKEN_EXPIRE_MINUTES` — token lifetime in minutes.
- `MODEL_NAME`, `AZURE_OPENAI_*`, and/or `OPENAI_*` — set these if using OpenAI or Azure OpenAI as the LLM backend.

Security note: Do NOT commit `.env` or any file containing secrets into source control. Use environment-specific secret stores for production.

## How it works (user flow)

1. Start backend and frontend and open the web UI.
2. Register a new user or login.
3. Create a new agent / chat and provide a database configuration:
	- Choose your database type (Postgres, MySQL, Sqlite, SQL Server, Oracle, Databricks).
	- Enter connection details (host, port, username, password, database name, or connection string for some providers).
	- Click **Connect** — the app will list available tables.
	- Select which tables the agent may access (table-level restriction).
	- Optionally change the system prompt to give the agent custom instructions about your schema or behavior.
	- Save the configuration and start chatting.
4. During or after creating an agent you can:
	- Edit the config to change which tables are visible or to tweak the system prompt by clicking gear icon beside database name near left bottom corner.
	- Rename the chat thread for easier organization.
	- Archive/unarchive chats to keep your workspace tidy.
	- Toggle light/dark mode from the UI.

The app uses a default system prompt if you do not provide one.

## Screenshots

Login screen

![Login Page](assets/Login_Page.png)

Example chat interface

![Example Chat](assets/Example_Chat.png)

Database configuration (step 1)

![Database Configuration 1](assets/Database_Configuration_1.png)

Database configuration (step 2)

![Database Configuration 2](assets/Database_Configuration_2.png)

Edit database config while chatting

![Edit Database Config During Chat](assets/Edit_Database_Config_During_Chat.png)

## Troubleshooting & Notes

- Some databases require additional drivers (for example, `psycopg2` for Postgres or `pyodbc` + platform ODBC drivers for SQL Server). Install system drivers as needed.
- If a connection fails, verify network access, credentials, and that the database accepts connections from your machine.
- For quick local testing, use SQLite with a local file path.

---

Enjoy exploring your data with natural-language chat!

