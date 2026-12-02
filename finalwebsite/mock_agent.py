#!/usr/bin/env python3
"""
Development stand-in for the LLM agent backend.

This is NOT the real agent. It serves the website and implements the two
endpoints described in API_CONTRACT.md by running fixed SQL against the
Phase 2 database. It exists so the front end can be developed and tested
before the real agent is ready, and so the real agent has a concrete
reference for the response shape.

Usage:
    python3 mock_agent.py [port]

Requires a PostgreSQL database loaded from database/phase2_dump.sql.
Set DATABASE_URL, or it defaults to the local cse412_demo database.
"""

import json
import os
import subprocess
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

DB = os.environ.get("CSE412_DB", "cse412_demo")

# question keyword -> (sql, explanation)
CANNED = [
    (
        ["idle"],
        """SELECT m.machine_id, m.machine_type,
       ROUND((SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))) / 60)::numeric, 2)
         AS total_idle_minutes
FROM machine m
JOIN activity_record a ON m.machine_id = a.machine_id
WHERE a.status = 'idle'
GROUP BY m.machine_id, m.machine_type
ORDER BY total_idle_minutes DESC""",
        "Ranked by total idle minutes across the recorded shift.",
    ),
    (
        ["active", "utilization", "used"],
        """SELECT m.machine_id, m.machine_type,
       ROUND((100.0 * SUM(CASE WHEN a.status = 'active'
                               THEN EXTRACT(EPOCH FROM (a.end_time - a.start_time))
                               ELSE 0 END)
              / SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))))::numeric, 2)
         AS active_percent
FROM machine m
JOIN activity_record a ON m.machine_id = a.machine_id
GROUP BY m.machine_id, m.machine_type
ORDER BY active_percent DESC""",
        "Share of each machine's recorded time spent in the active status.",
    ),
    (
        ["busiest", "time period", "hour"],
        """WITH hours AS (
    SELECT generate_series(
        date_trunc('hour', (SELECT MIN(start_time) FROM activity_record)),
        date_trunc('hour', (SELECT MAX(end_time)   FROM activity_record)),
        INTERVAL '1 hour') AS hour_start
)
SELECT h.hour_start,
       COUNT(DISTINCT a.machine_id) AS machines_active,
       ROUND(SUM(EXTRACT(EPOCH FROM (
            LEAST(a.end_time, h.hour_start + INTERVAL '1 hour')
          - GREATEST(a.start_time, h.hour_start)))/60)::numeric, 2) AS active_minutes
FROM hours h
JOIN activity_record a
      ON a.status = 'active'
     AND a.start_time < h.hour_start + INTERVAL '1 hour'
     AND a.end_time   > h.hour_start
GROUP BY h.hour_start
ORDER BY active_minutes DESC""",
        "Active machine-minutes per hour, with records clipped to each hour boundary.",
    ),
]


def run_sql(sql):
    """Run read-only SQL via psql and return (columns, rows)."""
    out = subprocess.run(
        ["psql", "-X", "-d", DB, "-A", "-F", "\x1f", "--pset", "footer=off", "-c", sql],
        capture_output=True, text=True, timeout=15,
    )
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip().splitlines()[-1] if out.stderr else "query failed")
    lines = [ln for ln in out.stdout.splitlines() if ln.strip()]
    if not lines:
        return [], []
    columns = lines[0].split("\x1f")
    rows = [ln.split("\x1f") for ln in lines[1:]]
    return columns, rows


def answer(question):
    q = question.lower()
    for keywords, sql, note in CANNED:
        if any(k in q for k in keywords):
            columns, rows = run_sql(sql)
            return {
                "sql": sql + ";",
                "columns": columns,
                "rows": rows,
                "explanation": f"{note} {len(rows)} row(s) returned from the Phase 2 database.",
            }
    return {
        "sql": None, "columns": [], "rows": [],
        "explanation": "The mock agent only recognises idle, activity and busiest-hour questions. "
                       "The real agent will handle arbitrary questions.",
    }


class Handler(SimpleHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/health":
            self._send(200, {"status": "ok", "database": DB})
            return
        super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/ask":
            self._send(404, {"error": "unknown endpoint"})
            return
        try:
            n = int(self.headers.get("Content-Length") or 0)
            question = (json.loads(self.rfile.read(n) or b"{}") or {}).get("question", "")
            if not question.strip():
                self._send(400, {"error": "question is required"})
                return
            self._send(200, answer(question))
        except Exception as exc:
            self._send(500, {"error": str(exc)})

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8756
    print(f"mock agent + site on http://localhost:{port}  (database: {DB})")
    ThreadingHTTPServer(("", port), Handler).serve_forever()
