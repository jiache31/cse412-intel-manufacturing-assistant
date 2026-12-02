/* Demo responses used when the LLM agent endpoint is not reachable.
 *
 * Every number below was produced by running the SQL shown against the
 * Phase 2 database (database/phase2_dump.sql). Nothing here is invented.
 * This lets the site be developed and demonstrated before the agent is wired up.
 */

const DEMO_SCHEMA = [
  { table: 'machine',         rows: 6,  key: true  },
  { table: 'activity_record', rows: 30, key: true  },
  { table: 'component',       rows: 8,  key: false },
  { table: 'simulation_run',  rows: 1,  key: false },
  { table: 'station',         rows: 1,  key: false },
  { table: 'transducer',      rows: 1,  key: false },
  { table: 'signal',          rows: 2,  key: false },
  { table: 'measurement',     rows: 3,  key: false }
];

/* The seven representative requests from the Phase 1 proposal. */
const DEMO_QUESTIONS = [
  'Which machines have been idle the most?',
  'Which machines are the most overloaded and may be creating bottlenecks?',
  'Which machines spend the most time active compared with idle?',
  'Compare machine activity and show which machines are used the most and the least.',
  'During which time periods do machines become the busiest?',
  'Which machines have unusual activity patterns compared with the others?',
  'Show me a summary of machine activity for a selected time period.'
];

const DEMO_RESPONSES = [
  {
    match: ['idle the most', 'most idle', 'idle time', 'idle'],
    sql: `SELECT m.machine_id,
       m.machine_type,
       ROUND((SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))) / 60)::numeric, 2)
         AS total_idle_minutes
FROM machine m
JOIN activity_record a ON m.machine_id = a.machine_id
WHERE a.status = 'idle'
GROUP BY m.machine_id, m.machine_type
ORDER BY total_idle_minutes DESC;`,
    columns: ['machine_id', 'machine_type', 'total_idle_minutes'],
    rows: [
      [104, 'Inspection',       '120.00'],
      [102, 'Lithography',       '85.00'],
      [106, 'Ion Implantation',  '70.00'],
      [101, 'Etching',           '50.00'],
      [103, 'Deposition',        '25.00'],
      [105, 'Cleaning',          '10.00']
    ],
    explanation:
      'Machine 104 (Inspection) sat idle the longest at 120 minutes across the shift, ' +
      'followed by 102 (Lithography) at 85 minutes. Machine 105 (Cleaning) was idle least, only 10 minutes.'
  },

  {
    match: ['overloaded', 'bottleneck', 'bottlenecks'],
    sql: `WITH machine_time AS (
    SELECT m.machine_id, m.machine_type,
           SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))/60) AS total_minutes,
           SUM(CASE WHEN a.status = 'active'
                    THEN EXTRACT(EPOCH FROM (a.end_time - a.start_time))/60
                    ELSE 0 END) AS active_minutes,
           MAX(CASE WHEN a.status = 'active'
                    THEN EXTRACT(EPOCH FROM (a.end_time - a.start_time))/60
                    ELSE 0 END) AS longest_active_run
    FROM machine m
    JOIN activity_record a ON a.machine_id = m.machine_id
    GROUP BY m.machine_id, m.machine_type
)
SELECT machine_id, machine_type,
       ROUND(active_minutes::numeric, 2)  AS active_minutes,
       ROUND((100.0 * active_minutes / total_minutes)::numeric, 2) AS active_percent,
       ROUND(longest_active_run::numeric, 2) AS longest_active_run_min
FROM machine_time
WHERE active_minutes > (SELECT AVG(active_minutes) FROM machine_time)
ORDER BY active_minutes DESC, longest_active_run DESC;`,
    columns: ['machine_id', 'machine_type', 'active_minutes', 'active_percent', 'longest_active_run_min'],
    rows: [
      [103, 'Deposition', '215.00', '89.58', '90.00'],
      [105, 'Cleaning',   '215.00', '89.58', '80.00'],
      [101, 'Etching',    '190.00', '79.17', '70.00']
    ],
    explanation:
      'Three machines carry more active work than the fleet average of 177.5 minutes. ' +
      'Deposition (103) and Cleaning (105) are both busy 89.58% of the time, but Deposition ' +
      'runs a single unbroken 90-minute stretch, which makes it the more likely bottleneck.'
  },

  {
    match: ['active compared with idle', 'most time active', 'active vs idle', 'active percent', 'utilization'],
    sql: `SELECT m.machine_id,
       m.machine_type,
       ROUND((100.0 * SUM(CASE WHEN a.status = 'active'
                               THEN EXTRACT(EPOCH FROM (a.end_time - a.start_time))
                               ELSE 0 END)
              / SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))))::numeric, 2)
         AS active_percent
FROM machine m
JOIN activity_record a ON m.machine_id = a.machine_id
GROUP BY m.machine_id, m.machine_type
ORDER BY active_percent DESC;`,
    columns: ['machine_id', 'machine_type', 'active_percent'],
    rows: [
      [103, 'Deposition',       '89.58'],
      [105, 'Cleaning',         '89.58'],
      [101, 'Etching',          '79.17'],
      [106, 'Ion Implantation', '70.83'],
      [102, 'Lithography',      '64.58'],
      [104, 'Inspection',       '50.00']
    ],
    explanation:
      'Deposition and Cleaning spend the largest share of their recorded time active, both at 89.58%. ' +
      'Inspection is lowest at 50.00%, meaning it spends half the shift not running.'
  },

  {
    match: ['most and the least', 'most and least', 'compare machine activity', 'used the most'],
    sql: `SELECT m.machine_id,
       m.machine_type,
       ROUND((100.0 * SUM(CASE WHEN a.status = 'active'
                               THEN EXTRACT(EPOCH FROM (a.end_time - a.start_time))
                               ELSE 0 END)
              / SUM(EXTRACT(EPOCH FROM (a.end_time - a.start_time))))::numeric, 2)
         AS active_percent
FROM machine m
JOIN activity_record a ON m.machine_id = a.machine_id
GROUP BY m.machine_id, m.machine_type
ORDER BY active_percent DESC;`,
    columns: ['machine_id', 'machine_type', 'active_percent'],
    rows: [
      [103, 'Deposition',       '89.58'],
      [105, 'Cleaning',         '89.58'],
      [101, 'Etching',          '79.17'],
      [106, 'Ion Implantation', '70.83'],
      [102, 'Lithography',      '64.58'],
      [104, 'Inspection',       '50.00']
    ],
    explanation:
      'Ranked from most to least used: Deposition and Cleaning lead at 89.58%, and Inspection ' +
      'trails at 50.00%. The spread between the busiest and quietest machine is about 40 percentage points.'
  },

  {
    match: ['time periods', 'busiest', 'what hour', 'which hour', 'period'],
    sql: `WITH hours AS (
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
ORDER BY active_minutes DESC;`,
    columns: ['hour_start', 'machines_active', 'active_minutes'],
    rows: [
      ['2026-10-20 11:00:00', 6, '320.00'],
      ['2026-10-20 08:00:00', 6, '305.00'],
      ['2026-10-20 09:00:00', 6, '240.00'],
      ['2026-10-20 10:00:00', 6, '200.00']
    ],
    explanation:
      'The 11:00 hour is the busiest, with 320 active machine-minutes across all six machines. ' +
      'The 10:00 hour is the quietest at 200. Activity dips mid-shift and peaks at the end.'
  },

  {
    match: ['unusual', 'anomaly', 'anomalies', 'strange', 'outlier'],
    sql: null,
    columns: [],
    rows: [],
    notImplemented: true,
    explanation:
      'Detecting unusual activity patterns is not implemented in this phase. A meaningful ' +
      'anomaly measure has to compare each machine against the distribution of the others, ' +
      'rather than against a single average, and that is planned for future work. The other ' +
      'six proposal questions are supported.'
  },

  {
    match: ['summary', 'selected time period', 'between', 'during'],
    sql: `WITH window_bounds AS (
    SELECT TIMESTAMP '2026-10-20 09:00:00' AS win_start,
           TIMESTAMP '2026-10-20 11:00:00' AS win_end
)
SELECT m.machine_id, m.machine_type, a.status,
       COUNT(*) AS number_of_records,
       ROUND(SUM(EXTRACT(EPOCH FROM (
            LEAST(a.end_time, w.win_end) - GREATEST(a.start_time, w.win_start)))/60)::numeric, 2)
         AS minutes_in_window
FROM machine m
JOIN activity_record a ON a.machine_id = m.machine_id
CROSS JOIN window_bounds w
WHERE a.start_time < w.win_end
  AND a.end_time   > w.win_start
GROUP BY m.machine_id, m.machine_type, a.status
ORDER BY m.machine_id, a.status;`,
    columns: ['machine_id', 'machine_type', 'status', 'number_of_records', 'minutes_in_window'],
    rows: [
      [101, 'Etching',          'active',       1, '70.00'],
      [101, 'Etching',          'idle',         2, '50.00'],
      [102, 'Lithography',      'active',       2, '50.00'],
      [102, 'Lithography',      'idle',         2, '70.00'],
      [103, 'Deposition',       'active',       2, '105.00'],
      [103, 'Deposition',       'idle',         1, '15.00'],
      [104, 'Inspection',       'active',       1, '60.00'],
      [104, 'Inspection',       'idle',         2, '60.00'],
      [105, 'Cleaning',         'active',       2, '95.00'],
      [105, 'Cleaning',         'idle',         1, '10.00'],
      [105, 'Cleaning',         'maintenance',  1, '15.00'],
      [106, 'Ion Implantation', 'active',       1, '60.00'],
      [106, 'Ion Implantation', 'idle',         2, '60.00']
    ],
    explanation:
      'Between 09:00 and 11:00 every machine accounts for exactly 120 minutes across its statuses, ' +
      'which is the length of the window. Cleaning (105) is the only machine with a maintenance ' +
      'period in this window, 15 minutes of it.'
  }
];

/* Pick the demo response whose keywords best match the question. */
function matchDemoResponse(question) {
  const q = (question || '').toLowerCase();
  let best = null;
  let bestScore = 0;

  for (const resp of DEMO_RESPONSES) {
    for (const phrase of resp.match) {
      if (q.includes(phrase) && phrase.length > bestScore) {
        best = resp;
        bestScore = phrase.length;
      }
    }
  }
  return best;
}
