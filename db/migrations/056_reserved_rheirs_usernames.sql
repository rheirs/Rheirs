-- 056: reserve Rheirs-branded usernames (the product was renamed from Roomlet).
-- The existing roomlet_variant rows stay, so both names remain protected from impersonation.
-- Idempotent: safe to run more than once. Run in the Supabase SQL Editor.

INSERT INTO reserved_usernames (username, category) VALUES
  ('rheirs', 'roomlet_variant'), ('rheirsofficial', 'roomlet_variant'), ('officialrheirs', 'roomlet_variant'),
  ('rheirsteam', 'roomlet_variant'), ('rheirshq', 'roomlet_variant'), ('rheirsapp', 'roomlet_variant'),
  ('rheirssupport', 'roomlet_variant'), ('rheirsadmin', 'roomlet_variant'), ('getrheirs', 'roomlet_variant')
ON CONFLICT DO NOTHING;
