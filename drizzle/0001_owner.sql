-- Non-destructive upgrade. Existing achievement revisions and settings stay in place.
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_digest TEXT PRIMARY KEY,
  key_id TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS session_expiry ON admin_sessions(expires);
CREATE TABLE IF NOT EXISTS login_windows (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS window_expiry ON login_windows(expires);
