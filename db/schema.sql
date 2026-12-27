-- Platelist database schema
-- Run from the project folder:
--   psql -U postgres -d platelist -f db/schema.sql
--
-- Keep this order: each table links to tables above it.


-- 1. users
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- 2. places (links to users)

CREATE TABLE places (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL ,
  cuisine TEXT[] ,
  address TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lon	DOUBLE PRECISION	not null,
  status TEXT NOT NULL DEFAULT 'unverified' CHECK (status IN ('verified', 'unverified')),  osm_type text,
  osm_id BIGINT,
  added_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (osm_type, osm_id)
);

-- 3. lists (links to users)

CREATE TABLE lists (
  id SERIAL PRIMARY KEY,
  user_id int not null References users(id) ON DELETE CASCADE,
  title text not null ,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- 4. list_items (links to lists and places)
CREATE TABLE list_items (
  list_id INT REFERENCES lists(id) ON DELETE CASCADE,
  place_id int REFERENCES places(id),
  note text,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (list_id, place_id)
);

-- 5. ratings (links to users and places)

CREATE TABLE ratings (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  place_id int REFERENCES places(id),
  score smallint not null check(score between 1 and 10),
  cost_per_person int check (cost_per_person >0),
  review text,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, place_id)
);