-- SJ Home Interiors - schema v8: authenticator-app secrets for two-step admin sign-in
--
-- Applied automatically by the API on its first request after deploy (server/schema.js).
--   npx wrangler d1 execute <your-database-name> --remote --file=migrations/0007_admin_2fa.sql
--
-- Lost your phone? Remove the secret so the next sign-in shows a new QR code:
--   npx wrangler d1 execute <your-database-name> --remote --command "DELETE FROM admin_2fa WHERE email = 'you@gmail.com'"

CREATE TABLE IF NOT EXISTS admin_2fa (
  email TEXT PRIMARY KEY,
  secret TEXT NOT NULL,
  last_step INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_meta (key, value) VALUES ('version', '8')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
