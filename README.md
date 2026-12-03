# cse412-intel-manufacturing-assistant
CSE 412 final project. A web assistant for querying chip manufacturing simulation data in PostgreSQL using natural language.

## Database Setup

Start PostgreSQL and run these commands from the repository root. Use a new, empty database for the import. These instructions assume the use of the default admin user "postgres", however to put the database under a different user, replace every instance of "postgres" with your chosen user. 

### Create Database
```bash
createdb -U postgres cse412_demo
psql -U postgres -X -v ON_ERROR_STOP=1 -d cse412_demo -f database/phase2_dump.sql
```

### Verify Database Import
The script creates eight tables and loads the Phase 2 sample data. To verify the import, run:

```bash
psql -U postgres -X -d cse412_demo -c "SELECT COUNT(*) FROM activity_record;"
```
The expected result is `30` activity records.

### Final Setup
Before running the agent, open the command line interface for your operating system and run the respective command.

#### Windows (Command Prompt):
```bash
SET PGUSER="postgres"
SET PGPASSWORD="<your password>"
```
#### Windows (Powershell):
```bash
$env:PGUSER="postgres"
$env:PGPASSWORD="<your password>"
```
#### Mac/Linux:
```bash 
export PGUSER="postgres"
export PGPASSWORD="<your password>"
```

## Running Instructions
### With LLM Agent
1. Install the required packages. Python 3.12.3 was used for this version. From the "finalwebsite" folder:
    ```bash 
    python3 -m venv .venv
    source .venv/bin/activate
    pip install google-genai “psycopg[binary]” sqlglot
    ```

2. Create a read-only database account. This keeps the agent from running any SQL that can alter the database:
    ```bash 
    psql -X -d cse412_demo <<'SQL'
    CREATE ROLE agent_ro LOGIN PASSWORD 'CHOOSE_A_PASSWORD';
    GRANT CONNECT ON DATABASE cse412_demo TO agent_ro;
    GRANT USAGE ON SCHEMA public TO agent_ro;
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO agent_ro;
    ALTER ROLE agent_ro SET default_transaction_read_only = on;
    ALTER ROLE agent_ro SET statement_timeout = '5s';
    SQL
    ```
3. Retrieve a Gemini API key
4. Set the environment variables GEMINI_API_KEY and AGENT_DB_URL via the respective command for your operating system

    Windows (Command Prompt):
    ```bash 
    SET GEMINI_API_KEY="<your key>"
    SET AGENT_DB_URL="postgresql://agent_ro:CHOOSE_A_PASSWORD@localhost:5432/cse412_demo"
    ```

    Windows (Powershell):
    ```bash 
    $env:GEMINI_API_KEY="<your key>"
    $env:AGENT_DB_URL="postgresql://agent_ro:CHOOSE_A_PASSWORD@localhost:5432/cse412_demo"
    ```
    Mac/Linux:
    ```bash 
    export GEMINI_API_KEY="<your key>"
    export AGENT_DB_URL="postgresql://agent_ro:CHOOSE_A_PASSWORD@localhost:5432/cse412_demo"
    ```

5. Start the application. From the "finalwebsite" folder run: 
    ```bash 
    python3 agent.py 8756
    ```
    Then open http://localhost:8756/ in a web browser. If it is properly connected, the top right corner will show a green dot and say “Agent connected”

### Without LLM Agent

1. Open command line in the finalwebsite folder and run:
    ```bash 
    python3 -m http.server 8755
    ```
    Open http://localhost:8755  in a web browser. The website will display saved demonstration results rather than run live queries. This can be used to become familiar with the interface
