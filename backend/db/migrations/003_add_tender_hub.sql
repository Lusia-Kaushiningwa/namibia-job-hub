-- Adds the tender hub: every category now belongs to the 'jobs' or 'tenders' hub.
ALTER TABLE categories ADD COLUMN IF NOT EXISTS hub VARCHAR(10) NOT NULL DEFAULT 'jobs' CHECK (hub IN ('jobs','tenders'));
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_name_key;
CREATE UNIQUE INDEX IF NOT EXISTS categories_hub_name_key ON categories (hub, name);
INSERT INTO categories (hub, name) VALUES
  ('tenders','Government'), ('tenders','Public enterprises'), ('tenders','International'), ('tenders','Aggregators')
ON CONFLICT (hub, name) DO NOTHING;
