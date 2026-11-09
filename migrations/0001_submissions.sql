CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  type TEXT NOT NULL,
  page TEXT,
  name TEXT,
  email TEXT,
  data TEXT NOT NULL,
  ip_hash TEXT,
  country TEXT
);
CREATE INDEX IF NOT EXISTS idx_sub_ip_time ON submissions(ip_hash, created_at);
