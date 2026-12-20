-- Namibia Job Hub: PostgreSQL schema
-- Run with: npm run db:init

CREATE TYPE user_role AS ENUM ('job_seeker', 'platform_owner', 'admin');
CREATE TYPE platform_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(80)  NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password_hash TEXT,                       -- NULL for accounts that only use Google sign-in
  google_id     TEXT,
  role          user_role    NOT NULL DEFAULT 'job_seeker',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));
CREATE UNIQUE INDEX users_google_id_key ON users (google_id) WHERE google_id IS NOT NULL;

CREATE TABLE categories (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  hub  VARCHAR(10) NOT NULL DEFAULT 'jobs' CHECK (hub IN ('jobs','tenders'))
);
CREATE UNIQUE INDEX categories_hub_name_key ON categories (hub, name);

CREATE TABLE platforms (
  id               SERIAL PRIMARY KEY,
  owner_id         INT REFERENCES users(id) ON DELETE SET NULL,
  category_id      INT NOT NULL REFERENCES categories(id),
  name             VARCHAR(100) NOT NULL,
  url              TEXT         NOT NULL,
  description      TEXT         NOT NULL,
  coverage         VARCHAR(80)  NOT NULL DEFAULT 'Nationwide',
  tags             TEXT[]       NOT NULL DEFAULT '{}',
  logo_url         TEXT,
  logo_public_id   TEXT,
  status           platform_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  approved_by      INT REFERENCES users(id),
  approved_at      TIMESTAMPTZ,
  last_verified_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX platforms_url_key ON platforms (lower(url));
CREATE INDEX platforms_status_idx ON platforms (status, category_id);

CREATE TABLE vacancies (
  id          SERIAL PRIMARY KEY,
  platform_id INT NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
  title       VARCHAR(140) NOT NULL,
  url         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX vacancies_platform_idx ON vacancies (platform_id, created_at DESC);

-- When a user last opened a platform. Drives the "N new" badge.
CREATE TABLE vacancy_views (
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform_id  INT NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, platform_id)
);

CREATE TABLE reviews (
  id          SERIAL PRIMARY KEY,
  platform_id INT NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT NOT NULL,
  owner_reply TEXT,
  replied_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (platform_id, user_id)
);

INSERT INTO categories (name) VALUES
  ('Job websites'), ('Government'), ('Private sector'),
  ('Recruitment agencies'), ('Industry-specific'), ('International');
INSERT INTO categories (hub, name) VALUES
  ('tenders','Government'), ('tenders','Public enterprises'), ('tenders','International'), ('tenders','Aggregators');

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
