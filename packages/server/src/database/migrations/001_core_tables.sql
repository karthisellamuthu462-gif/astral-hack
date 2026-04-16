-- Teams
CREATE TABLE IF NOT EXISTS teams (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL UNIQUE,
  slack_channel TEXT,
  lead_slack_id TEXT,
  jira_project  TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Team members
CREATE TABLE IF NOT EXISTS team_members (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id       INTEGER REFERENCES teams(id) ON DELETE CASCADE,
  slack_user_id TEXT NOT NULL,
  display_name  TEXT,
  role          TEXT DEFAULT 'member',
  UNIQUE(team_id, slack_user_id)
);

-- Queries (core table)
CREATE TABLE IF NOT EXISTS queries (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  query_uid         TEXT NOT NULL UNIQUE,
  parent_query_id   INTEGER REFERENCES queries(id),
  slack_channel_id  TEXT NOT NULL,
  slack_thread_ts   TEXT NOT NULL,
  slack_message_ts  TEXT NOT NULL,
  requester_id      TEXT NOT NULL,
  assignee_id       TEXT,
  team_id           INTEGER REFERENCES teams(id),
  priority          TEXT DEFAULT 'P2',
  status            TEXT DEFAULT 'new',
  description       TEXT,
  blocked_reason    TEXT,
  satisfaction      INTEGER,
  reopen_count      INTEGER DEFAULT 0,
  reassign_count    INTEGER DEFAULT 0,
  jira_ticket_id    INTEGER,
  created_at        TEXT DEFAULT (datetime('now')),
  acknowledged_at   TEXT,
  first_response_at TEXT,
  resolved_at       TEXT,
  closed_at         TEXT,
  sla_first_resp_breached  INTEGER DEFAULT 0,
  sla_resolution_breached  INTEGER DEFAULT 0
);

-- Query history (audit trail)
CREATE TABLE IF NOT EXISTS query_history (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  query_id    INTEGER REFERENCES queries(id) ON DELETE CASCADE,
  event_type  TEXT,
  old_value   TEXT,
  new_value   TEXT,
  changed_by  TEXT,
  note        TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Insert default teams
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('Backend', 'AC');
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('Frontend', 'AC');
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('DevOps', 'AC');
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('QA', 'AC');
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('Data', 'AC');
INSERT OR IGNORE INTO teams (name, jira_project) VALUES ('Mobile', 'AC');
