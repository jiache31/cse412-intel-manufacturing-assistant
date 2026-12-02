# API contract — website ↔ LLM agent



The website is finished and works. It needs two HTTP endpoints from the agent.
If the agent implements exactly what is below, the site works with no changes.

There is a working reference implementation in `mock_agent.py` in this folder —
run it and the site goes live against it. Copying its response shape is the
fastest way to be sure we match.



## 1. `GET /api/health`

Used once when the page loads, to decide whether to show live answers or
saved demo data.

**Return 200 with any JSON body.** The site only checks the status code.

```json
{ "status": "ok", "database": "cse412_demo" }
```

If this endpoint is missing or returns an error, the site quietly switches to
saved results and shows an amber "Demo data (agent not connected)" badge.
Nothing breaks — but for the video you want the green "Agent connected" badge,
so this endpoint needs to exist.



## 2. `POST /api/ask`

The actual question.

**Request**

```json
{ "question": "Which machines have been idle the most?" }
```

**Response — 200**

```json
{
  "sql": "SELECT m.machine_id, ... ORDER BY total_idle_minutes DESC;",
  "columns": ["machine_id", "machine_type", "total_idle_minutes"],
  "rows": [
    [104, "Inspection", "120.00"],
    [102, "Lithography", "85.00"]
  ],
  "explanation": "Machine 104 sat idle longest at 120 minutes..."
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `sql` | string or `null` | yes | The SQL you ran. Shown in a collapsible panel. `null` hides the panel. |
| `columns` | array of strings | yes | Column headers, in order. `[]` hides the results table. |
| `rows` | array of arrays | yes | One inner array per row, values in the same order as `columns`. `[]` hides the table. |
| `explanation` | string | yes | Plain-English answer. This is the most prominent thing on the page — write it for a person, not a developer. |

Values inside `rows` may be strings or numbers; the site renders both. Columns
where every value parses as a number are automatically right-aligned.

**Response — error (400, 500, anything non-200)**

```json
{ "error": "Could not turn that question into SQL." }
```

The site shows the `error` text to the user. Write it as something a person can
read — it appears on screen verbatim.



## Things that matter

**Same origin.** The site calls `/api/ask` as a relative path, so the agent must
be served from the same host and port as the page, or you need CORS headers. The
simplest arrangement is what `mock_agent.py` does: one server that serves the
static files *and* handles `/api/*`.

**Timeout.** The site gives up after 30 seconds and shows an error. A Gemini call
plus one query is well inside that, but don't chain many agent steps per question.

**Keep SQL read-only.** The site displays whatever SQL you return. Restricting
the agent to `SELECT` protects the demo database from a bad generation, and it is
what the Phase 1 proposal promised ("mainly read-only queries").

**Question 6 is expected to fail.** "Which machines have unusual activity
patterns" is not implemented this phase. Returning a clear `explanation` saying
so is the correct behaviour, not an error.



## How to test that we match


1. Start your agent so it serves this folder's files plus `/api/*`.
2. Open the page. The badge top-right should go green, "Agent connected".
3. Click each of the seven example questions.
4. Any question that renders an answer, a table and the SQL panel is working.

If the badge stays amber, `/api/health` isn't returning 200.
If a question errors, the response shape doesn't match the table above.
