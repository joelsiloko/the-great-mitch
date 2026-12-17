CREATE TABLE usd_events (
  pledge_id TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('amount','details')),
  cents INTEGER NOT NULL,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  token_hash TEXT UNIQUE,
  delivery TEXT NOT NULL DEFAULT 'pending',
  PRIMARY KEY (pledge_id,stage)
);
