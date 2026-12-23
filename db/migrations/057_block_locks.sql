-- 057: per-block unlock codes ("Require a code" on a block).
--
-- How it works
--   * The owner marks a block as locked and sets a code in the editor. The editor
--     saves as before (a plain UPDATE of sections.blocks), but the trigger below
--     moves the real content of every locked block into block_locks and leaves
--     only a placeholder in sections.blocks. Everything that reads sections.blocks
--     (profile pages, OG images, RSS, sitemap, listing covers, embeds) therefore
--     never sees locked content.
--   * The code is stored as a bcrypt hash. The plaintext code only ever exists in
--     the request that sets it and is stripped by the trigger.
--   * block_locks has RLS on and NO policies, so the anon and authenticated roles
--     cannot read it. Visitors reach locked content only through unlock_block(),
--     which only the service role can execute (called from /api/blocks/unlock,
--     after rate limiting). Owners reach their own locked content through
--     get_owner_locked_blocks().
--
-- ORDER MATTERS: run this migration BEFORE deploying the app version that shows
-- the "Require a code" option. The app checks for get_owner_locked_blocks() and
-- hides the option when it is missing, but running the SQL first is the safe path.
--
-- Idempotent: safe to run more than once. Run in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ── table ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS block_locks (
  section_id  UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  block_id    TEXT NOT NULL,
  block_type  TEXT NOT NULL,
  content     JSONB NOT NULL DEFAULT '{}'::jsonb,
  code_hash   TEXT NOT NULL,
  label       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (section_id, block_id)
);

ALTER TABLE block_locks ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: only the service role and the SECURITY DEFINER
-- functions below can touch this table.
REVOKE ALL ON block_locks FROM PUBLIC, anon, authenticated;

-- ── trigger: keep locked content out of sections.blocks ─────────────────
CREATE OR REPLACE FUNCTION sections_lock_blocks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_block        JSONB;
  v_out          JSONB := '[]'::jsonb;
  v_keep         TEXT[] := '{}';
  v_id           TEXT;
  v_code         TEXT;
  v_label        TEXT;
  v_hash         TEXT;
  v_existing     block_locks%ROWTYPE;
  v_found        BOOLEAN;
  v_placeholder  BOOLEAN;
  v_has_lock     BOOLEAN;
BEGIN
  IF NEW.blocks IS NOT DISTINCT FROM OLD.blocks THEN
    RETURN NEW;
  END IF;

  -- Fast path: nothing locked now and nothing locked before
  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(NEW.blocks) AS b(value)
    WHERE jsonb_typeof(b.value) = 'object' AND b.value ? 'lock'
  ) INTO v_has_lock;

  IF NOT v_has_lock THEN
    DELETE FROM block_locks WHERE section_id = NEW.id;
    RETURN NEW;
  END IF;

  FOR v_block IN
    SELECT t.value FROM jsonb_array_elements(NEW.blocks) WITH ORDINALITY AS t(value, ord) ORDER BY t.ord
  LOOP
    IF jsonb_typeof(v_block) IS DISTINCT FROM 'object' THEN
      v_out := v_out || jsonb_build_array(v_block);
      CONTINUE;
    END IF;

    v_id := v_block->>'id';

    IF v_id IS NOT NULL
       AND jsonb_typeof(v_block->'lock') = 'object'
       AND (v_block->'lock'->>'enabled') = 'true' THEN

      v_code  := NULLIF(btrim(v_block->'lock'->>'code'), '');
      v_label := left(NULLIF(btrim(v_block->'lock'->>'label'), ''), 80);
      v_placeholder := COALESCE(v_block->>'locked', '') = 'true';

      SELECT * INTO v_existing FROM block_locks WHERE section_id = NEW.id AND block_id = v_id;
      v_found := FOUND;

      IF v_code IS NOT NULL THEN
        IF char_length(v_code) < 4 OR char_length(v_code) > 64 THEN
          RAISE EXCEPTION 'An unlock code must be 4 to 64 characters' USING ERRCODE = '22023';
        END IF;
        v_hash := crypt(v_code, gen_salt('bf', 8));
      ELSIF v_found THEN
        v_hash := v_existing.code_hash;
      ELSE
        RAISE EXCEPTION 'A locked block needs an unlock code' USING ERRCODE = '22023';
      END IF;

      IF v_placeholder THEN
        -- A placeholder coming back (the editor never saw the content): keep what is stored
        IF NOT v_found THEN
          -- Nothing stored to protect or restore; keep an empty, unlocked block
          v_out := v_out || jsonb_build_array(
            jsonb_build_object('id', v_block->'id', 'type', v_block->'type',
                               'position', v_block->'position', 'content', '{}'::jsonb)
          );
          CONTINUE;
        END IF;
        UPDATE block_locks
           SET code_hash = v_hash, label = v_label, updated_at = NOW()
         WHERE section_id = NEW.id AND block_id = v_id;
      ELSE
        INSERT INTO block_locks (section_id, block_id, block_type, content, code_hash, label)
        VALUES (NEW.id, v_id, COALESCE(v_block->>'type', 'text'),
                COALESCE(v_block->'content', '{}'::jsonb), v_hash, v_label)
        ON CONFLICT (section_id, block_id) DO UPDATE
          SET block_type = EXCLUDED.block_type,
              content    = EXCLUDED.content,
              code_hash  = EXCLUDED.code_hash,
              label      = EXCLUDED.label,
              updated_at = NOW();
      END IF;

      v_keep := array_append(v_keep, v_id);
      v_out := v_out || jsonb_build_array(
        jsonb_build_object(
          'id', v_block->'id',
          'type', v_block->'type',
          'position', v_block->'position',
          'content', '{}'::jsonb,
          'locked', true,
          'lock', CASE WHEN v_label IS NOT NULL
                       THEN jsonb_build_object('enabled', true, 'label', v_label)
                       ELSE jsonb_build_object('enabled', true) END
        )
      );
    ELSE
      -- Not locked: drop any stray lock data (it could carry a plaintext code)
      v_out := v_out || jsonb_build_array(v_block - 'lock' - 'locked');
    END IF;
  END LOOP;

  -- Blocks that were removed or unlocked no longer have a stored lock
  DELETE FROM block_locks WHERE section_id = NEW.id AND NOT (block_id = ANY (v_keep));

  NEW.blocks := v_out;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION sections_lock_blocks() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sections_lock_blocks ON sections;
CREATE TRIGGER sections_lock_blocks
  BEFORE UPDATE OF blocks ON sections
  FOR EACH ROW EXECUTE FUNCTION sections_lock_blocks();

-- ── owner read: real content of the owner's locked blocks (for the editor) ──
CREATE OR REPLACE FUNCTION get_owner_locked_blocks(p_profile_id UUID)
RETURNS TABLE (section_id UUID, block_id TEXT, block_type TEXT, content JSONB, label TEXT)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT l.section_id, l.block_id, l.block_type, l.content, l.label
  FROM block_locks l
  JOIN sections s ON s.id = l.section_id
  JOIN profiles p ON p.id = s.profile_id
  WHERE s.profile_id = p_profile_id
    AND p.user_id = auth.uid();
$$;

REVOKE ALL ON FUNCTION get_owner_locked_blocks(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_owner_locked_blocks(UUID) TO authenticated;

-- ── visitor unlock: service role only (the API route rate limits first) ──
CREATE OR REPLACE FUNCTION unlock_block(p_section_id UUID, p_block_id TEXT, p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_row block_locks%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM block_locks WHERE section_id = p_section_id AND block_id = p_block_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF crypt(COALESCE(p_code, ''), v_row.code_hash) <> v_row.code_hash THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object('id', v_row.block_id, 'type', v_row.block_type, 'content', v_row.content);
END;
$$;

REVOKE ALL ON FUNCTION unlock_block(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION unlock_block(UUID, TEXT, TEXT) TO service_role;

-- ── storage cleanup: every file URL held in locked blocks of a section ──
-- Used when a section or account is deleted so locked uploads are not orphaned.
CREATE OR REPLACE FUNCTION get_locked_block_contents(p_section_ids UUID[])
RETURNS TABLE (section_id UUID, block_id TEXT, block_type TEXT, content JSONB)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT l.section_id, l.block_id, l.block_type, l.content
  FROM block_locks l
  WHERE l.section_id = ANY (p_section_ids);
$$;

REVOKE ALL ON FUNCTION get_locked_block_contents(UUID[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION get_locked_block_contents(UUID[]) TO service_role;
