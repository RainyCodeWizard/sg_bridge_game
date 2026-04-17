-- migrations/0010_live_games.sql
CREATE TABLE IF NOT EXISTS live_games (
  room_code    TEXT PRIMARY KEY,
  phase        TEXT NOT NULL,
  player_count INTEGER NOT NULL,
  player_names TEXT NOT NULL, -- JSON array or comma separated string
  group_name   TEXT,
  updated_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_live_games_updated_at ON live_games(updated_at DESC);
