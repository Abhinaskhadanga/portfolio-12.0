CREATE TABLE IF NOT EXISTS owner_binding (
  singleton INTEGER PRIMARY KEY CHECK(singleton = 1),
  subject TEXT NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY,
  draft TEXT NOT NULL,
  published TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  details TEXT NOT NULL,
  created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS portfolio_settings (
  name TEXT PRIMARY KEY,
  content TEXT NOT NULL
);
