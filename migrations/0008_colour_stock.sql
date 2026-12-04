-- SJ Home Interiors - schema v9: stock per colour
--
-- Applied automatically by the API on its first request after deploy (server/schema.js).
-- Kept here as the readable record; only run by hand against a database not yet upgraded:
--
--   npx wrangler d1 execute <your-database-name> --remote --file=migrations/0008_colour_stock.sql
--
-- color_stock_json holds { "Colour": count } for colours whose stock is tracked.
-- A count of 0 means that colour is sold out (customers can enquire but not order it).

ALTER TABLE products ADD COLUMN color_stock_json TEXT NOT NULL DEFAULT '{}';

INSERT INTO schema_meta (key, value) VALUES ('version', '9')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
