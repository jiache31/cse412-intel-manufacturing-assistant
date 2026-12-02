/* Intel Chip Manufacturing Data Assistant - front end
 *
 * Talks to the LLM agent at POST /api/ask (see API_CONTRACT.md).
 * If that endpoint is not available, falls back to verified demo responses
 * and says so clearly in the header, so a demo is never silently fake.
 */

const AGENT_URL  = '/api/ask';
const HEALTH_URL = '/api/health';
const REQUEST_TIMEOUT_MS = 30000;

let agentLive = false;

const el = {
  form:        document.getElementById('askForm'),
  question:    document.getElementById('question'),
  button:      document.getElementById('askButton'),
  chips:       document.getElementById('chips'),
  results:     document.getElementById('results'),
  placeholder: document.getElementById('placeholder'),
  answerText:  document.getElementById('answerText'),
  tableBlock:  document.getElementById('tableBlock'),
  resultHead:  document.getElementById('resultHead'),
  resultBody:  document.getElementById('resultBody'),
  rowCount:    document.getElementById('rowCount'),
  sqlBlock:    document.getElementById('sqlBlock'),
  sqlText:     document.getElementById('sqlText'),
  errorBox:    document.getElementById('errorBox'),
  errorTitle:  document.getElementById('errorTitle'),
  errorText:   document.getElementById('errorText'),
  status:      document.getElementById('status'),
  statusLabel: document.getElementById('statusLabel'),
  schemaList:  document.getElementById('schemaList'),
  footerMode:  document.getElementById('footerMode')
};

/* ---------------- startup ---------------- */

document.addEventListener('DOMContentLoaded', () => {
  renderChips();
  renderSchema(DEMO_SCHEMA);
  checkAgent();
  el.form.addEventListener('submit', onSubmit);
});

function renderChips() {
  DEMO_QUESTIONS.forEach(q => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = q;
    b.addEventListener('click', () => {
      el.question.value = q;
      el.question.focus();
      el.form.requestSubmit();
    });
    el.chips.appendChild(b);
  });
}

function renderSchema(tables) {
  el.schemaList.innerHTML = '';
  tables.forEach(t => {
    const li = document.createElement('li');
    if (t.key) li.className = 'key';
    const name = document.createElement('span');
    name.textContent = t.table;
    const n = document.createElement('span');
    n.className = 'n';
    n.textContent = t.rows + (t.rows === 1 ? ' row' : ' rows');
    li.append(name, n);
    el.schemaList.appendChild(li);
  });
}

/* Decide once at load whether the agent backend is reachable. */
async function checkAgent() {
  try {
    const res = await fetchWithTimeout(HEALTH_URL, { method: 'GET' }, 4000);
    if (!res.ok) throw new Error('health check returned ' + res.status);
    agentLive = true;
    setStatus('live', 'Agent connected');
  } catch (_) {
    agentLive = false;
    setStatus('demo', 'Demo data (agent not connected)');
  }
}

function setStatus(state, label) {
  el.status.dataset.state = state;
  el.statusLabel.textContent = label;
  el.footerMode.textContent =
    state === 'live'
      ? 'Answers are generated live by the LLM agent against PostgreSQL.'
      : 'Showing saved results from the Phase 2 database. Start the agent for live answers.';
}

/* ---------------- asking ---------------- */

async function onSubmit(event) {
  event.preventDefault();
  const question = el.question.value.trim();
  if (!question) return;

  setLoading(true);
  hide(el.errorBox);

  try {
    let answer;
    if (agentLive) {
      try {
        answer = await askAgent(question);
      } catch (err) {
        if (!isUnreachable(err)) throw err;
        /* The agent answered the health check at load but is not answering now.
         * Say so in the badge before falling back, so the page never passes a
         * saved result off as a live one. */
        agentLive = false;
        setStatus('demo', 'Demo data (agent stopped responding)');
        answer = await askDemo(question);
        answer.explanation =
          'The agent stopped responding, so this is a saved result. ' + answer.explanation;
      }
    } else {
      answer = await askDemo(question);
    }
    showAnswer(answer);
  } catch (err) {
    showError(err);
  } finally {
    setLoading(false);
  }
}

async function askAgent(question) {
  const res = await fetchWithTimeout(AGENT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question })
  }, REQUEST_TIMEOUT_MS);

  let payload;
  try {
    payload = await res.json();
  } catch (_) {
    throw new Error('The agent replied with something that was not JSON.');
  }

  if (!res.ok) {
    throw new Error(payload && payload.error ? payload.error : 'The agent returned an error.');
  }
  return normalise(payload);
}

/* Small delay so the demo path feels like a real request rather than an instant swap. */
function askDemo(question) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const hit = matchDemoResponse(question);
      if (!hit) {
        reject(new Error(
          'No saved result matches that question. While the agent is offline the site can only ' +
          'answer the seven example questions below. Start the agent to ask anything else.'
        ));
        return;
      }
      resolve(normalise(hit));
    }, 450);
  });
}

/* Accept both the agent payload and the demo objects, and fill in anything missing. */
function normalise(p) {
  return {
    sql:            typeof p.sql === 'string' ? p.sql : null,
    columns:        Array.isArray(p.columns) ? p.columns : [],
    rows:           Array.isArray(p.rows) ? p.rows : [],
    explanation:    typeof p.explanation === 'string' ? p.explanation : '',
    notImplemented: Boolean(p.notImplemented)
  };
}

/* ---------------- rendering ---------------- */

function showAnswer(a) {
  hide(el.placeholder);
  hide(el.errorBox);

  el.answerText.textContent = a.explanation || 'The agent returned no explanation.';

  if (a.rows.length && a.columns.length) {
    renderTable(a.columns, a.rows);
    show(el.tableBlock);
  } else {
    hide(el.tableBlock);
  }

  if (a.sql) {
    el.sqlText.textContent = a.sql;
    show(el.sqlBlock);
  } else {
    hide(el.sqlBlock);
  }

  show(el.results);
  el.results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderTable(columns, rows) {
  el.resultHead.innerHTML = '';
  el.resultBody.innerHTML = '';

  const numeric = columns.map((_, i) => rows.every(r => isNumeric(r[i])));

  columns.forEach((c, i) => {
    const th = document.createElement('th');
    th.textContent = c;
    if (numeric[i]) th.className = 'num';
    el.resultHead.appendChild(th);
  });

  rows.forEach(r => {
    const tr = document.createElement('tr');
    columns.forEach((_, i) => {
      const td = document.createElement('td');
      td.textContent = r[i] === null || r[i] === undefined ? '' : String(r[i]);
      if (numeric[i]) td.className = 'num';
      tr.appendChild(td);
    });
    el.resultBody.appendChild(tr);
  });

  el.rowCount.textContent = rows.length + (rows.length === 1 ? ' row' : ' rows');
}

function isNumeric(v) {
  if (v === null || v === undefined || v === '') return false;
  return !Number.isNaN(Number(v));
}

function showError(err) {
  hide(el.results);
  hide(el.placeholder);
  el.errorTitle.textContent = agentLive ? 'The agent could not answer that' : 'No saved result for that question';
  el.errorText.textContent = err && err.message ? err.message : String(err);
  show(el.errorBox);
}

/* ---------------- helpers ---------------- */

function setLoading(on) {
  el.button.disabled = on;
  el.button.textContent = on ? 'Asking…' : 'Ask';
  document.body.classList.toggle('is-loading', on);
}

/* A dead connection or a timeout - not an error the agent itself reported. */
function isUnreachable(err) {
  return err instanceof TypeError || (err && err.name === 'AbortError');
}

function show(node) { node.hidden = false; }
function hide(node) { node.hidden = true; }

function fetchWithTimeout(url, options, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(url, { ...options, signal: controller.signal })
    .finally(() => clearTimeout(timer));
}
