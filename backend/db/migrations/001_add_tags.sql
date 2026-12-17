-- For databases created before tags existed. Run once:
-- psql "$DATABASE_URL" -f db/migrations/001_add_tags.sql
ALTER TABLE platforms ADD COLUMN IF NOT EXISTS tags TEXT[] NOT NULL DEFAULT '{}';
