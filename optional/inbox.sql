CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS portfolio_settings (
  name TEXT PRIMARY KEY,
  content TEXT NOT NULL
);
