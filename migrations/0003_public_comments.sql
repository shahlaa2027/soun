-- Public comments on the first report (published by the commenter's explicit choice).
-- The worker also creates this table on first use. status: 'visible' | 'hidden' (hidden by the team).
CREATE TABLE IF NOT EXISTS public_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  submission_id INTEGER,
  name TEXT NOT NULL,
  role TEXT,
  org TEXT,
  section TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible'
);
CREATE INDEX IF NOT EXISTS idx_pc_status ON public_comments(status, id);
