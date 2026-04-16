-- Jira tickets
CREATE TABLE IF NOT EXISTS jira_tickets (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  query_id              INTEGER REFERENCES queries(id),
  jira_key              TEXT NOT NULL,
  jira_url              TEXT,
  jira_project          TEXT,
  jira_status           TEXT,
  jira_board_column     TEXT,
  jira_board_id         INTEGER,
  parent_jira_key       TEXT,
  is_sub_ticket         INTEGER DEFAULT 0,
  sub_ticket_count      INTEGER DEFAULT 0,
  sub_tickets_done      INTEGER DEFAULT 0,
  last_status_change_at TEXT,
  last_synced_at        TEXT DEFAULT (datetime('now')),
  created_at            TEXT DEFAULT (datetime('now'))
);

-- Jira column transition history
CREATE TABLE IF NOT EXISTS jira_column_history (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  jira_ticket_id  INTEGER REFERENCES jira_tickets(id),
  old_column      TEXT,
  new_column      TEXT,
  changed_at      TEXT DEFAULT (datetime('now'))
);

-- SLA config
CREATE TABLE IF NOT EXISTS sla_config (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  priority                  TEXT NOT NULL UNIQUE,
  first_response_minutes    INTEGER NOT NULL,
  resolution_minutes        INTEGER NOT NULL,
  escalation_minutes        INTEGER,
  reminder_interval_minutes INTEGER
);

INSERT OR IGNORE INTO sla_config (priority, first_response_minutes, resolution_minutes, escalation_minutes, reminder_interval_minutes) VALUES ('P0', 15, 240, 30, 120);
INSERT OR IGNORE INTO sla_config (priority, first_response_minutes, resolution_minutes, escalation_minutes, reminder_interval_minutes) VALUES ('P1', 60, 1440, 120, 240);
INSERT OR IGNORE INTO sla_config (priority, first_response_minutes, resolution_minutes, escalation_minutes, reminder_interval_minutes) VALUES ('P2', 240, 4320, 480, 1440);
INSERT OR IGNORE INTO sla_config (priority, first_response_minutes, resolution_minutes, escalation_minutes, reminder_interval_minutes) VALUES ('P3', 1440, 10080, 2880, 2880);

-- SLA breaches
CREATE TABLE IF NOT EXISTS sla_breaches (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  query_id    INTEGER REFERENCES queries(id),
  breach_type TEXT,
  breached_at TEXT DEFAULT (datetime('now')),
  notified    INTEGER DEFAULT 0
);

-- Reminders
CREATE TABLE IF NOT EXISTS reminders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  query_id      INTEGER REFERENCES queries(id),
  reminder_type TEXT,
  target_user   TEXT,
  scheduled_at  TEXT NOT NULL,
  sent_at       TEXT,
  cancelled     INTEGER DEFAULT 0
);
