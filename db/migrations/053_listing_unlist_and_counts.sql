-- ============================================================================
-- Migration 053: Unlisting, confirmed-email sync and count visibility
--
-- Implements decisions from the Rheirs product plan:
--   1. Profile-level unlisting (admins only): listing_status, unlisted_at,
--      unlisted_by, unlisted_reason. Unlisting only removes the profile from the
--      Profiles page, label pages and the sitemap. The profile page keeps working.
--   2. profiles.email_confirmed: a synced copy of auth.users.email_confirmed_at,
--      so the listing query can check "confirmed email" without the service role.
--   3. Count visibility: owners can see bookmark counts (and can switch that off),
--      view counts are always visible to the owner and only shown to visitors when
--      the owner switches show_view_count_public on.
--
-- Run after 052. Safe to re-run (idempotent). Keep a copy outside the repo
-- because db/ is gitignored.
-- ============================================================================
BEGIN;

-- ── 1. Unlisting ────────────────────────────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS listing_status TEXT NOT NULL DEFAULT 'listed';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS unlisted_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS unlisted_by UUID;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS unlisted_reason TEXT;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_listing_status_check;
ALTER TABLE profiles
  ADD CONSTRAINT profiles_listing_status_check
  CHECK (listing_status IN ('listed', 'unlisted'));

CREATE INDEX IF NOT EXISTS idx_profiles_unlisted
  ON profiles (unlisted_at DESC) WHERE listing_status = 'unlisted';

-- ── 2. Confirmed email, synced from auth ────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_confirmed BOOLEAN NOT NULL DEFAULT FALSE;

-- Backfill existing profiles.
UPDATE profiles p
   SET email_confirmed = TRUE
  FROM auth.users u
 WHERE u.id = p.user_id
   AND u.email_confirmed_at IS NOT NULL
   AND p.email_confirmed = FALSE;

-- Keep it in sync when a user confirms (or changes) their email.
CREATE OR REPLACE FUNCTION sync_profile_email_confirmed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
     SET email_confirmed = (NEW.email_confirmed_at IS NOT NULL)
   WHERE user_id = NEW.id
     AND email_confirmed IS DISTINCT FROM (NEW.email_confirmed_at IS NOT NULL);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_email_confirmed
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_profile_email_confirmed();

-- A profile created after the user already confirmed starts out confirmed.
CREATE OR REPLACE FUNCTION set_profile_email_confirmed_on_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.email_confirmed := COALESCE(
    (SELECT u.email_confirmed_at IS NOT NULL FROM auth.users u WHERE u.id = NEW.user_id),
    FALSE
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_zz_set_email_confirmed ON profiles;
CREATE TRIGGER profiles_zz_set_email_confirmed
  BEFORE INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_profile_email_confirmed_on_insert();

-- ── 3. Count visibility ─────────────────────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS show_view_count_public BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS show_bookmark_count_owner BOOLEAN NOT NULL DEFAULT TRUE;

-- ── 4. Only the service role may change listing / confirmation fields ──────
-- The "profiles_update_own" policy lets a signed-in user update any column of
-- their own row. Without this guard a user could relist themselves from the
-- browser console. Same pattern as migration 050.
CREATE OR REPLACE FUNCTION prevent_self_listing_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.listing_status IS DISTINCT FROM 'listed'
         OR NEW.unlisted_at IS NOT NULL
         OR NEW.unlisted_by IS NOT NULL
         OR NEW.unlisted_reason IS NOT NULL
         OR NEW.email_confirmed IS DISTINCT FROM FALSE THEN
        RAISE EXCEPTION 'Listing fields can only be set by a service-role request'
          USING ERRCODE = 'insufficient_privilege';
      END IF;
    ELSE
      IF NEW.listing_status IS DISTINCT FROM OLD.listing_status
         OR NEW.unlisted_at IS DISTINCT FROM OLD.unlisted_at
         OR NEW.unlisted_by IS DISTINCT FROM OLD.unlisted_by
         OR NEW.unlisted_reason IS DISTINCT FROM OLD.unlisted_reason
         OR NEW.email_confirmed IS DISTINCT FROM OLD.email_confirmed THEN
        RAISE EXCEPTION 'Listing fields can only be changed by a service-role request'
          USING ERRCODE = 'insufficient_privilege';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Trigger names sort alphabetically, so the guard (profiles_guard_*) runs before
-- profiles_zz_set_email_confirmed and never sees the value that trigger sets.
DROP TRIGGER IF EXISTS profiles_guard_listing_update ON profiles;
CREATE TRIGGER profiles_guard_listing_update
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION prevent_self_listing_changes();

DROP TRIGGER IF EXISTS profiles_guard_listing_insert ON profiles;
CREATE TRIGGER profiles_guard_listing_insert
  BEFORE INSERT ON profiles
  FOR EACH ROW EXECUTE FUNCTION prevent_self_listing_changes();

COMMIT;

-- To verify (should raise "insufficient_privilege"):
--   BEGIN;
--   SET LOCAL ROLE authenticated;
--   SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"<your user uuid>"}';
--   UPDATE profiles SET listing_status = 'unlisted' WHERE user_id = '<your user uuid>';
--   ROLLBACK;
