-- Up Migration

-- The email is stored lowercase, so the UNIQUE index treats Ann@x.io and ann@x.io as one account
CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE CHECK (email = lower(email) AND char_length(email) <= 254),
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'FREE' CHECK (role IN ('FREE', 'ADMIN')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Down Migration

DROP TABLE users;
