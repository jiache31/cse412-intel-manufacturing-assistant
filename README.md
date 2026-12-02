# cse412-intel-manufacturing-assistant
CSE 412 final project. A web assistant for querying chip manufacturing simulation data in PostgreSQL using natural language.

## Database Setup

Start PostgreSQL and run these commands from the repository root. Use a new, empty database for the import.

```bash
createdb cse412_demo
psql -X -v ON_ERROR_STOP=1 -d cse412_demo -f database/phase2_dump.sql
```

The script creates eight tables and loads the Phase 2 sample data. To verify the import, run:

```bash
psql -X -d cse412_demo -c "SELECT COUNT(*) FROM activity_record;"
```

The expected result is `30` activity records.
