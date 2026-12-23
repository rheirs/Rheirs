-- ============================================================================
-- Migration 019: Reserved Usernames Protection
-- ============================================================================
-- Prevents users from claiming usernames that would either break routing
-- (static Next.js routes) or enable impersonation (brands, staff roles,
-- Rheirs variants).
--
-- This is a DATABASE-LEVEL safeguard. Even if client-side or API validation
-- is bypassed, Postgres will reject these usernames.
-- ============================================================================

-- ── 1. Create the reserved usernames table ──────────────────────────────────
CREATE TABLE IF NOT EXISTS reserved_usernames (
  username TEXT PRIMARY KEY,
  category TEXT NOT NULL, -- e.g., 'app_route', 'brand', 'role', etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. Insert all reserved usernames ────────────────────────────────────────
-- App routes (must match your Next.js app structure)
INSERT INTO reserved_usernames (username, category) VALUES
  ('gallery', 'app_route'),
  ('about', 'app_route'),
  ('login', 'app_route'),
  ('signup', 'app_route'),
  ('register', 'app_route'),
  ('settings', 'app_route'),
  ('dashboard', 'app_route'),
  ('help', 'app_route'),
  ('terms', 'app_route'),
  ('privacy', 'app_route'),
  ('pricing', 'app_route'),
  ('blog', 'app_route'),
  ('docs', 'app_route'),
  ('support', 'app_route'),
  ('explore', 'app_route'),
  ('search', 'app_route'),
  ('notifications', 'app_route'),
  ('messages', 'app_route'),
  ('api', 'app_route'),
  ('discover', 'app_route'),
  ('discover-list', 'app_route'),
  ('creators', 'app_route'),
  ('s', 'app_route'), -- section shortlink route

  -- Rheirs variants
  ('koregous', 'roomlet_variant'),
  ('roomlet', 'roomlet_variant'),
  ('roomletofficial', 'roomlet_variant'),
  ('officialroomlet', 'roomlet_variant'),
  ('roomletteam', 'roomlet_variant'),
  ('roomlethq', 'roomlet_variant'),
  ('roomletapp', 'roomlet_variant'),
  ('roomletsupport', 'roomlet_variant'),
  ('roomletadmin', 'roomlet_variant'),
  ('getroomlet', 'roomlet_variant'),

  -- Major third-party brands
  ('facebook', 'brand'),
  ('instagram', 'brand'),
  ('google', 'brand'),
  ('twitter', 'brand'),
  ('x', 'brand'),
  ('tiktok', 'brand'),
  ('discord', 'brand'),
  ('apple', 'brand'),
  ('microsoft', 'brand'),
  ('amazon', 'brand'),
  ('netflix', 'brand'),
  ('youtube', 'brand'),
  ('linkedin', 'brand'),
  ('snapchat', 'brand'),
  ('reddit', 'brand'),
  ('pinterest', 'brand'),
  ('whatsapp', 'brand'),
  ('telegram', 'brand'),
  ('spotify', 'brand'),
  ('twitch', 'brand'),
  ('github', 'brand'),
  ('slack', 'brand'),
  ('zoom', 'brand'),
  ('adobe', 'brand'),
  ('samsung', 'brand'),
  ('sony', 'brand'),
  ('nvidia', 'brand'),
  ('openai', 'brand'),
  ('anthropic', 'brand'),
  ('meta', 'brand'),

  -- Payment/financial brands
  ('paypal', 'financial'),
  ('stripe', 'financial'),
  ('venmo', 'financial'),
  ('visa', 'financial'),
  ('mastercard', 'financial'),
  ('cashapp', 'financial'),
  ('applepay', 'financial'),
  ('googlepay', 'financial'),
  ('revolut', 'financial'),
  ('wise', 'financial'),

  -- Role-based/authority terms
  ('admin', 'role'),
  ('administrator', 'role'),
  ('staff', 'role'),
  ('moderator', 'role'),
  ('mod', 'role'),
  ('support', 'role'),
  ('security', 'role'),
  ('verified', 'role'),
  ('official', 'role'),
  ('team', 'role'),
  ('system', 'role'),
  ('root', 'role'),
  ('owner', 'role'),
  ('founder', 'role'),
  ('help', 'role'),
  ('contact', 'role'),

  -- Generic reserved
  ('null', 'generic'),
  ('undefined', 'generic'),
  ('test', 'generic'),
  ('user', 'generic'),
  ('username', 'generic'),
  ('anonymous', 'generic'),
  ('guest', 'generic'),
  ('unknown', 'generic'),
  ('none', 'generic'),
  ('deleted', 'generic')
ON CONFLICT (username) DO NOTHING;

-- ── 3. Create validation function ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION validate_username()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if username is reserved (case-insensitive)
  IF EXISTS (
    SELECT 1 
    FROM reserved_usernames 
    WHERE LOWER(username) = LOWER(NEW.username)
  ) THEN
    RAISE EXCEPTION 'This username is reserved and cannot be used'
      USING ERRCODE = '23514'; -- check_violation
  END IF;

  -- Check length
  IF LENGTH(TRIM(NEW.username)) < 3 OR LENGTH(TRIM(NEW.username)) > 20 THEN
    RAISE EXCEPTION 'Username must be 3-20 characters long'
      USING ERRCODE = '23514';
  END IF;

  -- Check format (alphanumeric + underscore only)
  IF NEW.username !~ '^[a-zA-Z0-9_]+$' THEN
    RAISE EXCEPTION 'Username can only contain letters, numbers, and underscores'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

-- ── 4. Create trigger for INSERT ────────────────────────────────────────────
DROP TRIGGER IF EXISTS profiles_validate_username_insert ON profiles;
CREATE TRIGGER profiles_validate_username_insert
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_username();

-- ── 5. Prevent username changes (username should be immutable after creation) 
-- This trigger already exists but let's ensure it's properly set up
-- The function prevent_username_change() should already exist from previous migrations

-- ── 6. Create index on reserved_usernames for faster lookups ────────────────
CREATE INDEX IF NOT EXISTS idx_reserved_usernames_lower 
  ON reserved_usernames (LOWER(username));

-- ============================================================================
-- Notes:
-- ============================================================================
-- 1. This migration creates database-level protection against reserved usernames
-- 2. The client-side validation in reservedUsernames.ts should match this list
-- 3. To add more reserved usernames, update both:
--    - This SQL table
--    - src/shared/lib/reservedUsernames.ts
-- 4. Usernames are case-insensitive for reservation checks
-- 5. Existing usernames are not affected (grandfather clause)
-- ============================================================================
