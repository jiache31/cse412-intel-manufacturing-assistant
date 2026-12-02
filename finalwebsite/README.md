# Intel Chip Manufacturing Data Assistant — website

Front end for the CSE 412 final project. Ask a question about machine activity
in plain English; the page sends it to the LLM agent, then shows the answer, the
results table, and the SQL that produced them.

Built by Akshay (website). The LLM agent and PostgreSQL wiring is Matthew's;
the database dump is Jason's; the user manual is Isaac's.

## Files

| File | What it is |
|---|---|
| `index.html` | The page |
| `styles.css` | All styling. No framework, no build step. |
| `app.js` | Calls the agent, renders results, handles errors |
| `demo-data.js` | Saved results used when the agent is offline |
| `mock_agent.py` | Development stand-in for the agent — **not** the real one |
| `API_CONTRACT.md` | What the agent must return. This is the spec for the agent. |

Plain HTML, CSS and JavaScript. Nothing to install, nothing to compile.

## Running it

**Front end only** (shows saved demo results):

```bash
python3 -m http.server 8755
```

Open <http://localhost:8755>. The badge reads "Demo data (agent not connected)".

**With the mock agent** (real SQL against the Phase 2 database). Paths below
assume this folder sits at `website/` in the team repo:

```bash
createdb cse412_demo
psql -X -v ON_ERROR_STOP=1 -d cse412_demo -f ../database/phase2_dump.sql
python3 mock_agent.py 8756
```

Open <http://localhost:8756>. The badge turns green, "Agent connected".

**With the real agent:** serve these files from the agent's own server so
`/api/ask` resolves. See `API_CONTRACT.md`.

## Two modes, always visible

The page checks `/api/health` once on load.

- **Agent connected** (green) — answers are generated live.
- **Demo data** (amber) — the agent is unreachable, so the page falls back to
  saved results for the seven proposal questions.

The mode is always shown in the header and footer, so a demo can never look
live when it isn't. The saved results in `demo-data.js` were produced by running
the SQL shown against the Phase 2 database — they are real numbers, not
placeholders.

## Deploying

The front end is static and can be hosted anywhere, including Vercel. Note that
static hosting alone cannot run the agent or reach PostgreSQL — deployed on its
own, the site will show demo data. A live deployment needs the agent running as
a serverless function or a separate service, plus a hosted database.

## Known scope

Question 6 from the proposal, "which machines have unusual activity patterns",
is intentionally not implemented. The page gives a clear explanation rather than
an error. The other six proposal questions are supported.
