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

