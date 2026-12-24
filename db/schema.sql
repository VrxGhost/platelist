-- Platelist database schema
-- Run from the project folder:
--   psql -U postgres -d platelist -f db/schema.sql
--
-- Keep this order: each table links to tables above it.


-- 1. users


-- 2. places (links to users)


-- 3. lists (links to users)


-- 4. list_items (links to lists and places)


-- 5. ratings (links to users and places)
