-- Automatic new-post detection: how each platform is checked and which items were already seen.
ALTER TABLE platforms ADD COLUMN IF NOT EXISTS feed_url TEXT;
ALTER TABLE platforms ADD COLUMN IF NOT EXISTS watch_method VARCHAR(10);
ALTER TABLE platforms ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ;
ALTER TABLE platforms ADD COLUMN IF NOT EXISTS check_error TEXT;
CREATE TABLE IF NOT EXISTS seen_items (
  platform_id INT  NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
  link        TEXT NOT NULL,
  seen_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (platform_id, link)
);
