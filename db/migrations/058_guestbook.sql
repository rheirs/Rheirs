-- 058: guestbook block ("leave a note").
--
-- A guestbook is a block on a page (type 'guestbook'). Visitors post short notes through
-- POST /api/guestbook (service role, rate limited, filtered). Notes wait for the page
-- owner's approval unless the owner turned approval off in the block's settings.
--
--   * Public (anon + signed in): can read APPROVED notes of pages they can see.
--   * Page owner: can read every note on their pages, approve (change status) or delete.
--   * Admins: can read and delete any note.
--   * Nobody can insert directly: there is no INSERT policy, only the API route can.
--
-- No IP address or account is stored with a note; abuse limits live in the API route.
--
-- Idempotent: safe to run more than once. Run in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS guestbook_notes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id   UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  block_id     TEXT NOT NULL,
  author_name  TEXT,
  message      TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT guestbook_notes_status_check CHECK (status IN ('pending', 'approved')),
  CONSTRAINT guestbook_notes_message_length CHECK (char_length(message) BETWEEN 1 AND 280),
  CONSTRAINT guestbook_notes_name_length CHECK (author_name IS NULL OR char_length(author_name) <= 40)
);

CREATE INDEX IF NOT EXISTS guestbook_notes_block_idx
  ON guestbook_notes (section_id, block_id, status, created_at DESC);

ALTER TABLE guestbook_notes ENABLE ROW LEVEL SECURITY;

-- Table privileges: read for everyone (RLS decides which rows), moderation for signed-in owners.
REVOKE ALL ON guestbook_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON guestbook_notes TO anon, authenticated;
GRANT UPDATE (status) ON guestbook_notes TO authenticated;
GRANT DELETE ON guestbook_notes TO authenticated;

DROP POLICY IF EXISTS guestbook_notes_select_approved ON guestbook_notes;
CREATE POLICY guestbook_notes_select_approved ON guestbook_notes
  FOR SELECT
  USING (
    status = 'approved'
    -- The sections table's own policy decides which pages the viewer may see
    AND EXISTS (SELECT 1 FROM sections s WHERE s.id = guestbook_notes.section_id)
  );

DROP POLICY IF EXISTS guestbook_notes_select_owner ON guestbook_notes;
CREATE POLICY guestbook_notes_select_owner ON guestbook_notes
  FOR SELECT
  USING (
    auth.uid() = (
      SELECT p.user_id FROM sections s JOIN profiles p ON p.id = s.profile_id
      WHERE s.id = guestbook_notes.section_id
    )
  );

DROP POLICY IF EXISTS guestbook_notes_select_admin ON guestbook_notes;
CREATE POLICY guestbook_notes_select_admin ON guestbook_notes
  FOR SELECT
  USING (is_admin(auth.uid()));

DROP POLICY IF EXISTS guestbook_notes_update_owner ON guestbook_notes;
CREATE POLICY guestbook_notes_update_owner ON guestbook_notes
  FOR UPDATE
  USING (
    auth.uid() = (
      SELECT p.user_id FROM sections s JOIN profiles p ON p.id = s.profile_id
      WHERE s.id = guestbook_notes.section_id
    )
  )
  WITH CHECK (
    auth.uid() = (
      SELECT p.user_id FROM sections s JOIN profiles p ON p.id = s.profile_id
      WHERE s.id = guestbook_notes.section_id
    )
  );

DROP POLICY IF EXISTS guestbook_notes_delete_owner ON guestbook_notes;
CREATE POLICY guestbook_notes_delete_owner ON guestbook_notes
  FOR DELETE
  USING (
    auth.uid() = (
      SELECT p.user_id FROM sections s JOIN profiles p ON p.id = s.profile_id
      WHERE s.id = guestbook_notes.section_id
    )
  );

DROP POLICY IF EXISTS guestbook_notes_delete_admin ON guestbook_notes;
CREATE POLICY guestbook_notes_delete_admin ON guestbook_notes
  FOR DELETE
  USING (is_admin(auth.uid()));
