-- Namibia Job Hub – PostgreSQL schema
-- Safe to run more than once (uses IF NOT EXISTS).

-- ---------------------------------------------------------------
-- users: registered accounts and their role
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash TEXT         NOT NULL,
  role          VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
-- Emails are unique regardless of upper/lower case.
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (lower(email));

-- ---------------------------------------------------------------
-- organizations: agencies, companies and institutions behind a website
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(150) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- categories: industries / sectors
-- is_general = "Multiple industries" style categories that are not
-- offered as a filter in the directory.
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(80) NOT NULL UNIQUE,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_general  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- websites: approved recruitment website listings
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS websites (
  id                    SERIAL PRIMARY KEY,
  organization_id       INTEGER REFERENCES organizations(id) ON DELETE SET NULL,
  name                  VARCHAR(150) NOT NULL,
  url                   VARCHAR(500) NOT NULL,
  -- normalised URL (host + path, no www/protocol/query) used to block duplicates
  url_key               VARCHAR(500) NOT NULL UNIQUE,
  description           TEXT NOT NULL,
  platform_type         VARCHAR(20) NOT NULL
                        CHECK (platform_type IN ('job_board','government','agency','company_careers','international')),
  sector                VARCHAR(10) NOT NULL DEFAULT 'private' CHECK (sector IN ('public','private')),
  coverage              VARCHAR(15) NOT NULL DEFAULT 'local'   CHECK (coverage IN ('local','international')),
  geographic_coverage   VARCHAR(100) NOT NULL DEFAULT 'Namibia',
  application_method    VARCHAR(200) NOT NULL DEFAULT 'Apply on the original website',
  registration_required BOOLEAN NOT NULL DEFAULT FALSE,
  cv_upload_supported   BOOLEAN NOT NULL DEFAULT FALSE,
  last_verified_at      TIMESTAMPTZ,
  link_status           VARCHAR(10) NOT NULL DEFAULT 'unknown' CHECK (link_status IN ('unknown','ok','broken')),
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  -- Set the first time vacancies are collected automatically; used by the first-visit rule.
  tracking_started_at   TIMESTAMPTZ,
  created_by            INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS websites_platform_type_idx ON websites (platform_type);

-- ---------------------------------------------------------------
-- website_categories: many-to-many link between websites and categories
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS website_categories (
  website_id  INTEGER NOT NULL REFERENCES websites(id)   ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (website_id, category_id)
);

-- ---------------------------------------------------------------
-- submissions: websites suggested by registered users, awaiting review
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS submissions (
  id                    SERIAL PRIMARY KEY,
  user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                  VARCHAR(150) NOT NULL,
  url                   VARCHAR(500) NOT NULL,
  url_key               VARCHAR(500) NOT NULL,
  description           TEXT NOT NULL,
  platform_type         VARCHAR(20) NOT NULL
                        CHECK (platform_type IN ('job_board','government','agency','company_careers','international')),
  sector                VARCHAR(10) NOT NULL DEFAULT 'private' CHECK (sector IN ('public','private')),
  coverage              VARCHAR(15) NOT NULL DEFAULT 'local'   CHECK (coverage IN ('local','international')),
  geographic_coverage   VARCHAR(100) NOT NULL DEFAULT 'Namibia',
  application_method    VARCHAR(200) NOT NULL DEFAULT 'Apply on the original website',
  registration_required BOOLEAN NOT NULL DEFAULT FALSE,
  cv_upload_supported   BOOLEAN NOT NULL DEFAULT FALSE,
  organization_name     VARCHAR(150),
  category_ids          INTEGER[] NOT NULL DEFAULT '{}',
  notes                 VARCHAR(500),
  status                VARCHAR(10) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_notes           VARCHAR(500),
  reviewed_by           INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at           TIMESTAMPTZ,
  website_id            INTEGER REFERENCES websites(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS submissions_status_idx ON submissions (status);
CREATE INDEX IF NOT EXISTS submissions_user_idx   ON submissions (user_id);

-- ---------------------------------------------------------------
-- vacancy_sources: how vacancies are collected for a website
--   manual = admin adds them, rss = RSS/Atom feed, api = JSON endpoint
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vacancy_sources (
  id              SERIAL PRIMARY KEY,
  website_id      INTEGER NOT NULL UNIQUE REFERENCES websites(id) ON DELETE CASCADE,
  method          VARCHAR(10) NOT NULL DEFAULT 'manual' CHECK (method IN ('manual','rss','api')),
  source_url      VARCHAR(500),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_checked_at TIMESTAMPTZ,
  last_status     VARCHAR(300),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- vacancies: detected or manually added vacancy records
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vacancies (
  id          SERIAL PRIMARY KEY,
  website_id  INTEGER NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  title       VARCHAR(300) NOT NULL,
  url         VARCHAR(500),
  external_id VARCHAR(500),            -- id/link from the source, used to avoid duplicates
  posted_at   TIMESTAMPTZ,
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  source      VARCHAR(10) NOT NULL DEFAULT 'manual',
  created_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vacancies_website_detected_idx ON vacancies (website_id, detected_at);
CREATE UNIQUE INDEX IF NOT EXISTS vacancies_external_unique
  ON vacancies (website_id, external_id) WHERE external_id IS NOT NULL;

-- ---------------------------------------------------------------
-- user_website_visits: when each user last opened each website.
-- One row per (user, website) -> drives the personalised NEW badges.
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_website_visits (
  id              SERIAL PRIMARY KEY,
  user_id         INTEGER NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
  website_id      INTEGER NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  last_visited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_website_visits_unique UNIQUE (user_id, website_id)
);

-- ---------------------------------------------------------------
-- verification_logs: history of link checks
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS verification_logs (
  id          SERIAL PRIMARY KEY,
  website_id  INTEGER NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  checked_by  INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status_code INTEGER,
  ok          BOOLEAN NOT NULL,
  response_ms INTEGER,
  message     VARCHAR(300),
  checked_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS verification_logs_website_idx ON verification_logs (website_id, checked_at DESC);

-- ---------------------------------------------------------------
-- contact_messages: messages sent through the Contact page
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(255) NOT NULL,
  message    TEXT NOT NULL,
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
