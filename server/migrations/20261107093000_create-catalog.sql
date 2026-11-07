-- Up Migration

-- Lookup tables: names live in the DB, slugs stay the stable API values
CREATE TABLE categories (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);

CREATE TABLE platforms (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);

INSERT INTO categories (slug, name) VALUES
  ('structure', 'Structure'),
  ('keys-relations', 'Keys & relations'),
  ('indexes', 'Indexes'),
  ('triggers-timestamps', 'Triggers & timestamps'),
  ('constraints', 'Constraints'),
  ('naming', 'Naming'),
  ('business-logic', 'Business logic'),
  ('packs', 'Packs');

INSERT INTO platforms (slug, name) VALUES
  ('claude-code', 'Claude Code'),
  ('codex', 'Codex'),
  ('cursor', 'Cursor'),
  ('copilot', 'GitHub Copilot'),
  ('antigravity', 'Antigravity');

-- CHECKs repeat the Zod rules: the DB stays valid even if something skips the API
CREATE TABLE modules (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE
    CHECK (char_length(slug) <= 60 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text NOT NULL CHECK (kind IN ('RULE', 'SKILL', 'AI', 'PACK')),
  -- RESTRICT: a category that still has modules cannot be deleted
  category_id smallint NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  plan text NOT NULL CHECK (plan IN ('FREE', 'VIP')),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 160),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (updated_at >= created_at)
);

-- Many-to-many; the composite PK also blocks a platform listed twice
CREATE TABLE module_platforms (
  -- CASCADE: deleting a module removes its platform links
  module_id bigint NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
  platform_id smallint NOT NULL REFERENCES platforms (id) ON DELETE RESTRICT,
  PRIMARY KEY (module_id, platform_id)
);

-- Down Migration

DROP TABLE module_platforms;
DROP TABLE modules;
DROP TABLE platforms;
DROP TABLE categories;
