-- ============================================================================
-- Migration 052: Profile labels + private-by-default rooms
--
-- Implements two decisions from the Rheirs product plan:
--   1. Profile labels: up to 5 free-text labels per profile (profiles.labels).
--      Rules mirror src/shared/lib/profile-labels.ts. The CHECK constraint is a
--      safety net so a browser console cannot bypass the API validation.
--   2. New rooms (sections) are private by default. Only the column DEFAULT
--      changes: existing rows keep whatever `visible` value they have.
--
-- Safe to re-run (idempotent).
-- ============================================================================
BEGIN;

-- ── 1. Profile labels ───────────────────────────────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS labels TEXT[] NOT NULL DEFAULT '{}';

-- Valid label: 2-24 chars, lowercase, letters/numbers/spaces/hyphens, starts and
-- ends with a letter or number, and never a variant of "nsfw".
CREATE OR REPLACE FUNCTION profile_labels_valid(p_labels TEXT[])
RETURNS BOOLEAN
LANGUAGE sql IMMUTABLE
AS $$
  SELECT COALESCE(bool_and(
           char_length(l) BETWEEN 2 AND 24
           AND l = lower(l)
           AND l ~ '^[[:alnum:]][[:alnum:] -]*[[:alnum:]]$'
           AND regexp_replace(l, '[^[:alnum:]]', '', 'g') !~ 'nsfw'
         ), TRUE)
  FROM unnest(p_labels) AS l
$$;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_labels_valid;
ALTER TABLE profiles
  ADD CONSTRAINT profiles_labels_valid
  CHECK (cardinality(labels) <= 5 AND profile_labels_valid(labels))
  NOT VALID; -- NOT VALID: new writes are checked; there are no old labels to scan

CREATE INDEX IF NOT EXISTS idx_profiles_labels ON profiles USING gin (labels);

-- ── 2. Private by default ───────────────────────────────────────────────────
-- `visible = true` is what makes a room public on the profile.
ALTER TABLE sections ALTER COLUMN visible SET DEFAULT FALSE;

COMMIT;
