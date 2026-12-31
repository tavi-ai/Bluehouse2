PRAGMA foreign_keys = ON;

-- Passwordless email-link authentication for the single clinic owner.
-- No credentials or patient information are stored in these tables.
CREATE TABLE IF NOT EXISTS doctor_login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS doctor_login_tokens_expiry_idx ON doctor_login_tokens(expires_at);

CREATE TABLE IF NOT EXISTS doctor_sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS doctor_sessions_expiry_idx ON doctor_sessions(expires_at);

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  rate_key TEXT PRIMARY KEY,
  window_started_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
