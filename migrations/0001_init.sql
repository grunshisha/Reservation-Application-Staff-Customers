-- Paste this whole file into the D1 database's Console in the Cloudflare dashboard and run it once.

CREATE TABLE IF NOT EXISTS floor_tables (
  n      INTEGER PRIMARY KEY,
  cap    INTEGER NOT NULL DEFAULT 1,
  status TEXT    NOT NULL DEFAULT 'free',
  party  INTEGER NOT NULL DEFAULT 0,
  since  INTEGER
);
INSERT OR IGNORE INTO floor_tables (n) VALUES (1),(2),(3),(4),(5),(6),(7),(8);

CREATE TABLE IF NOT EXISTS reservations (
  id         TEXT PRIMARY KEY,
  name       TEXT    NOT NULL,
  note       TEXT    NOT NULL DEFAULT '',
  party      INTEGER NOT NULL,
  start      INTEGER NOT NULL,
  tables     TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'confirmed',
  source     TEXT    NOT NULL DEFAULT 'guest',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_res_start ON reservations (start);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT    NOT NULL,
  at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS date_overrides (
  date      TEXT PRIMARY KEY,
  closed    INTEGER NOT NULL DEFAULT 0,
  open_min  INTEGER NOT NULL DEFAULT 0,
  close_min INTEGER NOT NULL DEFAULT 0,
  note      TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
