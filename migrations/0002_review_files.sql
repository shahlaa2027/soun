-- Files attached to report reviews (POST /api/review). The worker also creates
-- this table on first use. Each file is split into ≤1.5 MB chunks (D1 row limit 2 MB).
CREATE TABLE IF NOT EXISTS review_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  chunk INTEGER NOT NULL,
  data BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rf_sub ON review_files(submission_id, chunk);
