-- Public session engagement is isolated from the existing account/authentication tables.
CREATE TABLE IF NOT EXISTS public_session_registry (
  session_key TEXT PRIMARY KEY,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS public_session_reactions (
  session_key TEXT NOT NULL REFERENCES public_session_registry(session_key) ON DELETE CASCADE,
  visitor_id TEXT NOT NULL,
  liked INTEGER NOT NULL DEFAULT 0 CHECK (liked IN (0, 1)),
  shared INTEGER NOT NULL DEFAULT 0 CHECK (shared IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (session_key, visitor_id)
) WITHOUT ROWID;

INSERT OR IGNORE INTO public_session_registry (session_key, active) VALUES
  ('ibrahim-matar/flamingo-wedding', 1),
  ('ibrahim-matar/villa-rihana', 1),
  ('ibrahim-matar/lora-hall', 1),
  ('ibrahim-matar/panorama-contractors-club', 1),
  ('ibrahim-matar/plaza-location', 1),
  ('ibrahim-matar/palace-shoubra', 1),
  ('ibrahim-matar/villa-location-haram', 1),
  ('ibrahim-matar/madinaty', 1),
  ('ibrahim-matar/maadi-island', 1),
  ('ibrahim-matar/villa-wazir', 1);
