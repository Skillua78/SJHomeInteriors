-- SJ Home Interiors - schema v7: admin-only star and reference on products
--
-- Applied automatically by the API on its first request after deploy (server/schema.js).
-- Kept here as the readable record; only run by hand against a database not yet upgraded:
--
--   npx wrangler d1 execute <your-database-name> --remote --file=migrations/0006_starred_admin_ref.sql

ALTER TABLE products ADD COLUMN is_starred INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN admin_ref TEXT NOT NULL DEFAULT '';

INSERT INTO schema_meta (key, value) VALUES ('version', '7')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
