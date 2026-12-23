-- 059: "new items" markers on bookmarks, and an account-level adult content setting.
--
-- Run this in the Supabase SQL Editor BEFORE deploying the app version that uses it.
-- Expects migration 057 (block_locks) if locked blocks are in use.
-- Idempotent: safe to run more than once.

BEGIN;

-- ── sections: item count and "new items" timestamp ──────────────────────
ALTER TABLE sections ADD COLUMN IF NOT EXISTS items_count    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sections ADD COLUMN IF NOT EXISTS items_added_at TIMESTAMPTZ;
ALTER TABLE sections ADD COLUMN IF NOT EXISTS quiet_until    TIMESTAMPTZ; -- "minor update, don't notify"

-- Keep in step with countSectionItems() in src/shared/lib/profile-listing.ts
CREATE OR REPLACE FUNCTION section_item_count(p_blocks JSONB)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(SUM(
    CASE b->>'type'
      WHEN 'image' THEN (COALESCE(b->'content'->'image'->>'url', '') <> '')::int
      WHEN 'gallery' THEN (
        SELECT COUNT(*)::int FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(b->'content'->'images') = 'array' THEN b->'content'->'images' ELSE '[]'::jsonb END
        ) i WHERE COALESCE(i->>'url', '') <> '')
      WHEN 'carousel' THEN (
        SELECT COUNT(*)::int FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(b->'content'->'images') = 'array' THEN b->'content'->'images' ELSE '[]'::jsonb END
        ) i WHERE COALESCE(i->>'url', '') <> '')
      WHEN 'audio' THEN (COALESCE(b->'content'->>'audioUrl', '') <> '')::int
      WHEN 'embed' THEN (COALESCE(b->'content'->>'embedUrl', '') <> ''
                         OR COALESCE(b->'content'->>'embedHtml', '') <> '')::int
      ELSE 0
    END
  ), 0)::int
  FROM jsonb_array_elements(
    CASE WHEN jsonb_typeof(p_blocks) = 'array' THEN p_blocks ELSE '[]'::jsonb END
  ) AS t(b)
$$;

-- Items in sections.blocks plus the ones migration 057 moved into block_locks
CREATE OR REPLACE FUNCTION section_total_items(p_section_id UUID, p_blocks JSONB)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_locked INTEGER := 0;
BEGIN
  IF to_regclass('public.block_locks') IS NOT NULL THEN
    SELECT section_item_count(jsonb_agg(jsonb_build_object('type', block_type, 'content', content)))
      INTO v_locked
      FROM block_locks WHERE section_id = p_section_id;
  END IF;
  RETURN section_item_count(p_blocks) + v_locked;
END;
$$;
REVOKE ALL ON FUNCTION section_total_items(UUID, JSONB) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION sections_track_items()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.items_count := section_total_items(NEW.id, NEW.blocks);
    NEW.items_added_at := NULL;
    RETURN NEW;
  END IF;

  -- Recounted on every update: a change inside a locked block leaves
  -- sections.blocks identical, so comparing blocks would miss it.
  NEW.items_count := section_total_items(NEW.id, NEW.blocks);

  -- Both values are owned by this trigger; whatever the client sent is ignored
  IF NEW.items_count > OLD.items_count
     AND (NEW.quiet_until IS NULL OR NEW.quiet_until <= now()) THEN
    NEW.items_added_at := now();
  ELSE
    NEW.items_added_at := OLD.items_added_at;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION sections_track_items() FROM PUBLIC, anon, authenticated;

-- Backfill counts without creating markers and without touching updated_at
DROP TRIGGER IF EXISTS sections_zz_track_items ON sections;

DO $$
DECLARE
  v_touch BOOLEAN := EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgrelid = 'public.sections'::regclass AND tgname = 'sections_set_updated_at' AND tgenabled <> 'D'
  );
BEGIN
  IF v_touch THEN ALTER TABLE sections DISABLE TRIGGER sections_set_updated_at; END IF;
  UPDATE sections SET items_count = section_total_items(id, blocks)
   WHERE items_count IS DISTINCT FROM section_total_items(id, blocks);
  IF v_touch THEN ALTER TABLE sections ENABLE TRIGGER sections_set_updated_at; END IF;
END $$;

-- The "zz" matters: triggers run in name order, and this one must run after
-- sections_lock_blocks (057) has moved locked content into block_locks.
CREATE TRIGGER sections_zz_track_items
  BEFORE INSERT OR UPDATE ON sections
  FOR EACH ROW EXECUTE FUNCTION sections_track_items();

-- ── bookmarks: when the follower last looked, and mute ──────────────────
ALTER TABLE bookmarks ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE bookmarks ADD COLUMN IF NOT EXISTS muted        BOOLEAN     NOT NULL DEFAULT FALSE;

-- bookmarks has no UPDATE policy on purpose; these functions are the only way in
CREATE OR REPLACE FUNCTION mark_bookmark_seen(p_section_id UUID, p_seen_through TIMESTAMPTZ)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  -- p_seen_through is the items_added_at of the copy the visitor was shown, so a
  -- cached page cannot mark newer items as seen
  UPDATE bookmarks
     SET last_seen_at = GREATEST(last_seen_at, LEAST(p_seen_through, now()))
   WHERE user_id = auth.uid() AND section_id = p_section_id;
$$;

CREATE OR REPLACE FUNCTION set_bookmark_muted(p_section_id UUID, p_muted BOOLEAN)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE bookmarks SET muted = p_muted
   WHERE user_id = auth.uid() AND section_id = p_section_id;
$$;

CREATE OR REPLACE FUNCTION count_updated_bookmarks()
RETURNS INTEGER
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT COUNT(*)::int
    FROM bookmarks b
    JOIN sections s ON s.id = b.section_id
   WHERE b.user_id = auth.uid()   -- public bookmark lists are readable, so filter explicitly
     AND NOT b.muted
     AND s.visible = TRUE
     AND s.items_added_at > b.last_seen_at;
$$;

REVOKE ALL ON FUNCTION mark_bookmark_seen(UUID, TIMESTAMPTZ) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION set_bookmark_muted(UUID, BOOLEAN)     FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION count_updated_bookmarks()             FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION mark_bookmark_seen(UUID, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION set_bookmark_muted(UUID, BOOLEAN)     TO authenticated;
GRANT EXECUTE ON FUNCTION count_updated_bookmarks()             TO authenticated;

-- ── account_settings: adult content opt-in ──────────────────────────────
-- A separate table because profiles is publicly readable.
CREATE TABLE IF NOT EXISTS account_settings (
  user_id               UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  adult_content_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  age_confirmed_at      TIMESTAMPTZ,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (NOT adult_content_enabled OR age_confirmed_at IS NOT NULL)
);

ALTER TABLE account_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON account_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON account_settings TO authenticated;

DROP POLICY IF EXISTS "account_settings_select_own" ON account_settings;
CREATE POLICY "account_settings_select_own" ON account_settings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Writes go through here so the confirmation date is always set by the database
CREATE OR REPLACE FUNCTION set_adult_content(p_enabled BOOLEAN, p_confirm_age BOOLEAN DEFAULT FALSE)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_confirmed TIMESTAMPTZ;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  SELECT age_confirmed_at INTO v_confirmed FROM account_settings WHERE user_id = auth.uid();
  IF v_confirmed IS NULL AND p_confirm_age THEN
    v_confirmed := now();
  END IF;

  IF p_enabled AND v_confirmed IS NULL THEN
    RAISE EXCEPTION 'Confirm your age to turn on adult content' USING ERRCODE = '22023';
  END IF;

  INSERT INTO account_settings (user_id, adult_content_enabled, age_confirmed_at)
  VALUES (auth.uid(), p_enabled, v_confirmed)
  ON CONFLICT (user_id) DO UPDATE
    SET adult_content_enabled = EXCLUDED.adult_content_enabled,
        age_confirmed_at      = EXCLUDED.age_confirmed_at,
        updated_at            = now();
END;
$$;
REVOKE ALL ON FUNCTION set_adult_content(BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION set_adult_content(BOOLEAN, BOOLEAN) TO authenticated;

COMMIT;
