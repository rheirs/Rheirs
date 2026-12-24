-- NOTE: after running this file, run 062 and 063. 063 removes sections.published, so do not re-run this file afterwards.
-- ============================================================================
-- RHEIRS — CANONICAL SCHEMA (post-redesign)
-- Supersedes migrations 001-036. Safe to run on a fresh database.
-- For an already-migrated database, use 037_redesign_cleanup.sql instead.
--
-- ⚠ KNOWN INCOMPLETE: live introspection shows `sections` has 22 columns and
-- `profiles` has 14; this file accounts for 18 and 13 respectively. Two of
-- the missing `sections` columns (approval_status, reviewed_by) are included
-- below with confirmed constraints but unconfirmed defaults. The rest are
-- still unknown — see REDESIGN_NOTES.md before treating this as a complete
-- fresh-install replica of production.
-- ============================================================================

-- ============================================================================
-- SECTION 1: EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================================
-- SECTION 2: TABLES
-- (dependency order: categories, profiles -> sections -> everything else)
-- ============================================================================

-- ── categories ──────────────────────────────────────────────────────────
-- No subcategories table. It was dropped in migration 010 in favor of tags;
-- migration 030 referenced it again by mistake (see REDESIGN_NOTES.md).
CREATE TABLE IF NOT EXISTS categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT,
  icon        TEXT,
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── profiles ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username         TEXT NOT NULL,
  display_name     TEXT,
  bio              TEXT,
  avatar_url       TEXT,
  banner_url       TEXT,
  og_banner_url    TEXT,                                   -- 036
  theme            TEXT NOT NULL DEFAULT 'default',
  is_admin         BOOLEAN NOT NULL DEFAULT FALSE,          -- 012
  bookmarks_public BOOLEAN NOT NULL DEFAULT FALSE,          -- 032
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT profiles_username_unique UNIQUE (username),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  CONSTRAINT profiles_bio_length CHECK (bio IS NULL OR char_length(bio) <= 500),
  CONSTRAINT profiles_display_name_length CHECK (display_name IS NULL OR char_length(display_name) <= 100),
  CONSTRAINT profiles_avatar_url_format CHECK (avatar_url IS NULL OR avatar_url ~ '^https?://'),
  CONSTRAINT profiles_banner_url_format CHECK (banner_url IS NULL OR banner_url ~ '^https?://')
);

-- ── sections ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sections (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  blocks          JSONB NOT NULL DEFAULT '[]'::jsonb,
  position        INTEGER NOT NULL DEFAULT 0,
  visible         BOOLEAN NOT NULL DEFAULT true,
  published       BOOLEAN NOT NULL DEFAULT FALSE,           -- 002-007
  published_at    TIMESTAMPTZ,                              -- 002-007
  category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,  -- 002-007
  view_count      INTEGER NOT NULL DEFAULT 0,               -- 002-007
  last_viewed_at  TIMESTAMPTZ,                              -- 002-007
  last_featured_at TIMESTAMPTZ,                             -- 024
  is_nsfw         BOOLEAN NOT NULL DEFAULT false,            -- 028
  og_image_url    TEXT,                                     -- 035
  -- The two lines below are confirmed from your live constraints (no source
  -- migration seen), so the CHECK/FK are exact — but default and nullability
  -- are guesses. Your `sections` has 22 live columns; this schema only
  -- accounts for 18 of them. Do not treat this table definition as complete
  -- until the remaining ~4 columns (and profiles' 1 unaccounted column) are
  -- confirmed — see REDESIGN_NOTES.md.
  approval_status TEXT DEFAULT 'draft',                      -- UNCONFIRMED default/nullability — CHECK below is exact
  reviewed_by     UUID REFERENCES auth.users(id) ON DELETE SET NULL,  -- UNCONFIRMED nullability, FK direction confirmed
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT sections_title_length CHECK (char_length(title) BETWEEN 1 AND 100),
  CONSTRAINT sections_position_non_negative CHECK (position >= 0),
  CONSTRAINT sections_blocks_is_array CHECK (jsonb_typeof(blocks) = 'array'),
  CONSTRAINT check_published_has_category CHECK (NOT published OR category_id IS NOT NULL),
  CONSTRAINT sections_approval_status_check CHECK (approval_status = ANY (ARRAY['draft', 'pending', 'approved', 'rejected']))
);

-- ── tags + section_tags ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tags (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL UNIQUE,
  slug         TEXT NOT NULL UNIQUE,
  description  TEXT,
  usage_count  INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS section_tags (
  section_id  UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  tag_id      UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (section_id, tag_id)
);

-- ── section_views ───────────────────────────────────────────────────────
-- Kept intentionally (032 preserved it for future analytics/ranking) even
-- though bookmarks is now the primary engagement signal.
CREATE TABLE IF NOT EXISTS section_views (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id  UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  viewer_ip   TEXT NOT NULL,
  viewed_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  view_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE (section_id, viewer_ip, view_date)
);

-- ── reports ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reports (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id        UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  reporter_user_id  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  reporter_ip       TEXT,
  reason            TEXT NOT NULL CHECK (reason IN ('spam', 'harassment', 'adult_content', 'violence', 'copyright')),
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  admin_notes       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at       TIMESTAMPTZ
);

-- ── featured_sections ───────────────────────────────────────────────────
-- Final shape after 024 -> 025 (category shelves) -> 026/027 (FK/RLS fix).
CREATE TABLE IF NOT EXISTS featured_sections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id      UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  category_id     UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  priority        INTEGER NOT NULL DEFAULT 0,
  featured_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  featured_until  TIMESTAMPTZ,
  featured_by     UUID NOT NULL REFERENCES profiles(user_id),  -- no ON DELETE SET NULL: column is NOT NULL, so that action could never fire (see REDESIGN_NOTES.md)
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_priority_nonnegative CHECK (priority >= 0),
  CONSTRAINT chk_dates_valid CHECK (featured_until IS NULL OR featured_until >= featured_at),
  CONSTRAINT featured_sections_section_category_unique UNIQUE (section_id, category_id)
);

-- ── bookmarks ───────────────────────────────────────────────────────────
-- user_id now correctly references profiles(user_id) — see REDESIGN_NOTES.md
-- for why the original profiles(id) FK meant bookmarking likely never worked.
CREATE TABLE IF NOT EXISTS bookmarks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  section_id  UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, section_id)
);

-- ── reserved_usernames ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reserved_usernames (
  username    TEXT PRIMARY KEY,
  category    TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- SECTION 3: INDEXES
-- ============================================================================

-- categories
CREATE INDEX IF NOT EXISTS idx_categories_position ON categories(position);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);

-- profiles
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_username_trgm ON profiles USING GIN (username gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON profiles(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_og_banner_url ON profiles(og_banner_url) WHERE og_banner_url IS NOT NULL;

-- sections
-- NOTE: idx_sections_published_date (published, published_at DESC) from the
-- old gallery migration is intentionally omitted — idx_sections_published_feed
-- below is a strict superset (same leading columns + an id tie-breaker).
CREATE INDEX IF NOT EXISTS idx_sections_blocks ON sections USING gin(blocks);
CREATE INDEX IF NOT EXISTS idx_sections_profile_id ON sections(profile_id);
CREATE INDEX IF NOT EXISTS idx_sections_profile_position ON sections(profile_id, position ASC);
CREATE INDEX IF NOT EXISTS idx_sections_profile_visible ON sections(profile_id, position ASC) WHERE visible = true;
CREATE INDEX IF NOT EXISTS idx_sections_profile_published ON sections(profile_id, published) WHERE published = TRUE;
CREATE INDEX IF NOT EXISTS idx_sections_published_category ON sections(published, category_id) WHERE published = TRUE;
CREATE INDEX IF NOT EXISTS idx_sections_published_views ON sections(published, view_count DESC) WHERE published = TRUE;
CREATE INDEX IF NOT EXISTS idx_sections_title_search ON sections USING gin(to_tsvector('english', title)) WHERE published = TRUE;
CREATE INDEX IF NOT EXISTS idx_sections_last_featured ON sections(last_featured_at) WHERE last_featured_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_sections_og_image_url ON sections(og_image_url) WHERE og_image_url IS NOT NULL;
-- Feed API composite indexes (029)
CREATE INDEX IF NOT EXISTS idx_sections_published_feed ON sections(published, published_at DESC, id DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_sections_category_published ON sections(category_id, published_at DESC, id DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_sections_nsfw_published ON sections(is_nsfw, published_at DESC, id DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_sections_category_nsfw_published ON sections(category_id, is_nsfw, published_at DESC, id DESC) WHERE published = true;
CREATE INDEX IF NOT EXISTS idx_sections_pagination ON sections(id, published_at) WHERE published = true;

-- tags / section_tags
CREATE INDEX IF NOT EXISTS idx_tags_slug ON tags(slug);
CREATE INDEX IF NOT EXISTS idx_tags_usage ON tags(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_tags_name_search ON tags USING gin(to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_section_tags_section ON section_tags(section_id);
CREATE INDEX IF NOT EXISTS idx_section_tags_tag ON section_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_section_tags_created ON section_tags(created_at DESC);

-- section_views
CREATE INDEX IF NOT EXISTS idx_section_views_section ON section_views(section_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_section_views_recent ON section_views(viewed_at DESC);

-- reports
CREATE INDEX IF NOT EXISTS idx_reports_section ON reports(section_id, status);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_pending ON reports(section_id) WHERE status = 'pending';

-- featured_sections
CREATE INDEX IF NOT EXISTS idx_featured_category_priority ON featured_sections(category_id, priority ASC);
CREATE INDEX IF NOT EXISTS idx_featured_until ON featured_sections(featured_until) WHERE featured_until IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_featured_section_id ON featured_sections(section_id);

-- bookmarks
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_section ON bookmarks(section_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_created_at ON bookmarks(created_at DESC);

-- reserved_usernames
CREATE INDEX IF NOT EXISTS idx_reserved_usernames_lower ON reserved_usernames(LOWER(username));

-- ============================================================================
-- SECTION 4: FUNCTIONS
-- ============================================================================

-- one shared "touch updated_at" trigger fn, replacing update_updated_at_column(),
-- update_featured_sections_timestamp(), and the ad-hoc copy in the rules file
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- one shared admin-check, replacing is_user_admin() (buggy, unused) and the
-- ~5 duplicated inline EXISTS(...) checks scattered across 012/016/018/024/026
CREATE OR REPLACE FUNCTION is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql SECURITY DEFINER STABLE
AS $$
  SELECT COALESCE((SELECT p.is_admin FROM profiles p WHERE p.user_id = check_user_id), false);
$$;

-- blocks a user from granting themselves admin through the normal
-- "update own profile" policy; only a service-role request may flip it
CREATE OR REPLACE FUNCTION prevent_self_admin_escalation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin AND auth.role() != 'service_role' THEN
    RAISE EXCEPTION 'is_admin can only be changed by a service-role request'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION prevent_username_change()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.username IS DISTINCT FROM NEW.username THEN
    RAISE EXCEPTION 'Username cannot be changed after account creation'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

-- reserved-name check only; format/length are now table CHECK constraints
CREATE OR REPLACE FUNCTION validate_username_not_reserved()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM reserved_usernames WHERE LOWER(username) = LOWER(NEW.username)) THEN
    RAISE EXCEPTION 'This username is reserved and cannot be used'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION enforce_section_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_count INTEGER;
  v_limit CONSTANT INTEGER := 50;
BEGIN
  SELECT COUNT(*) INTO v_count FROM sections WHERE profile_id = NEW.profile_id;
  IF v_count >= v_limit THEN
    RAISE EXCEPTION 'Maximum of % sections per profile reached', v_limit
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION create_profile_for_user(
  p_user_id UUID, p_username TEXT, p_display_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_profile_id UUID;
  v_clean_username TEXT;
BEGIN
  v_clean_username := LOWER(TRIM(p_username));
  IF v_clean_username !~ '^[a-z0-9_]{3,30}$' THEN
    RAISE EXCEPTION 'Invalid username format: must be 3-30 characters, letters/numbers/underscores only'
      USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'user_id cannot be null' USING ERRCODE = 'invalid_parameter_value';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE username = v_clean_username) THEN
    RAISE EXCEPTION 'Username already taken: %', v_clean_username USING ERRCODE = 'unique_violation';
  END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'User already has a profile' USING ERRCODE = 'unique_violation';
  END IF;
  INSERT INTO profiles (user_id, username, display_name)
  VALUES (p_user_id, v_clean_username, TRIM(COALESCE(p_display_name, v_clean_username)))
  RETURNING id INTO v_profile_id;
  RETURN v_profile_id;
END;
$$;
REVOKE ALL ON FUNCTION create_profile_for_user(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION create_profile_for_user(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION reorder_sections(p_profile_id UUID, p_section_ids UUID[])
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_section_id UUID;
  v_position INTEGER := 0;
BEGIN
  SELECT user_id INTO v_user_id FROM profiles WHERE id = p_profile_id;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'no_data_found';
  END IF;
  IF v_user_id != auth.uid() THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF (SELECT COUNT(*) FROM sections WHERE id = ANY(p_section_ids) AND profile_id = p_profile_id)
     != array_length(p_section_ids, 1) THEN
    RAISE EXCEPTION 'One or more section IDs do not belong to this profile'
      USING ERRCODE = 'invalid_parameter_value';
  END IF;
  FOREACH v_section_id IN ARRAY p_section_ids LOOP
    UPDATE sections SET position = v_position WHERE id = v_section_id AND profile_id = p_profile_id;
    v_position := v_position + 1;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION reorder_sections(UUID, UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION reorder_sections(UUID, UUID[]) TO authenticated;

-- optional stub-profile-on-signup safety net; disabled by default (see trigger section)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_username TEXT;
BEGIN
  v_username := SUBSTRING('user_' || REPLACE(NEW.id::text, '-', ''), 1, 30);
  INSERT INTO profiles (user_id, username, display_name)
  VALUES (NEW.id, v_username, COALESCE(NEW.raw_user_meta_data->>'display_name', v_username))
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- view tracking: one implementation, two callable names (app code may use either)
CREATE OR REPLACE FUNCTION increment_section_views(section_uuid UUID)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE new_count INTEGER;
BEGIN
  UPDATE sections
  SET view_count = COALESCE(view_count, 0) + 1, last_viewed_at = NOW()
  WHERE id = section_uuid
  RETURNING view_count INTO new_count;
  RETURN new_count;
END;
$$;

CREATE OR REPLACE FUNCTION increment_view_count(section_id UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER
AS $$
  SELECT increment_section_views(section_id);
$$;
GRANT EXECUTE ON FUNCTION increment_section_views(UUID) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION increment_view_count(UUID) TO authenticated, anon;

CREATE OR REPLACE FUNCTION count_pending_reports(section_uuid UUID)
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE report_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO report_count FROM reports WHERE section_id = section_uuid AND status = 'pending';
  RETURN report_count;
END;
$$;

CREATE OR REPLACE FUNCTION auto_unpublish_section()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE pending_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO pending_count FROM reports WHERE section_id = NEW.section_id AND status = 'pending';
  IF pending_count >= 5 THEN
    UPDATE sections SET published = FALSE WHERE id = NEW.section_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION get_or_create_tag(tag_name TEXT)
RETURNS UUID LANGUAGE plpgsql AS $$
DECLARE
  tag_uuid UUID;
  tag_slug TEXT;
BEGIN
  tag_slug := lower(regexp_replace(trim(tag_name), '\s+', '-', 'g'));
  SELECT id INTO tag_uuid FROM tags WHERE slug = tag_slug;
  IF tag_uuid IS NULL THEN
    INSERT INTO tags (name, slug) VALUES (trim(tag_name), tag_slug) RETURNING id INTO tag_uuid;
  END IF;
  RETURN tag_uuid;
END;
$$;

CREATE OR REPLACE FUNCTION add_tag_to_section(section_uuid UUID, tag_name TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE tag_uuid UUID;
BEGIN
  tag_uuid := get_or_create_tag(tag_name);
  INSERT INTO section_tags (section_id, tag_id) VALUES (section_uuid, tag_uuid)
  ON CONFLICT (section_id, tag_id) DO NOTHING;
  RETURN tag_uuid;
END;
$$;

CREATE OR REPLACE FUNCTION remove_tag_from_section(section_uuid UUID, tag_uuid UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  DELETE FROM section_tags WHERE section_id = section_uuid AND tag_id = tag_uuid;
END;
$$;

CREATE OR REPLACE FUNCTION get_popular_tags(limit_count INTEGER DEFAULT 20)
RETURNS TABLE(id UUID, name TEXT, slug TEXT, usage_count INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT t.id, t.name, t.slug, t.usage_count FROM tags t
  WHERE t.usage_count > 0 ORDER BY t.usage_count DESC, t.name ASC LIMIT limit_count;
END;
$$;

CREATE OR REPLACE FUNCTION search_tags(search_query TEXT, limit_count INTEGER DEFAULT 10)
RETURNS TABLE(id UUID, name TEXT, slug TEXT, usage_count INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT t.id, t.name, t.slug, t.usage_count FROM tags t
  WHERE t.name ILIKE '%' || search_query || '%' OR t.slug ILIKE '%' || search_query || '%'
  ORDER BY t.usage_count DESC, t.name ASC LIMIT limit_count;
END;
$$;

CREATE OR REPLACE FUNCTION update_tag_usage_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE tags SET usage_count = usage_count + 1 WHERE id = NEW.tag_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE tags SET usage_count = usage_count - 1 WHERE id = OLD.tag_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION get_section_bookmark_count(p_section_id UUID)
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE bookmark_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO bookmark_count FROM bookmarks WHERE section_id = p_section_id;
  RETURN bookmark_count;
END;
$$;
GRANT EXECUTE ON FUNCTION get_section_bookmark_count(UUID) TO authenticated, anon;

CREATE OR REPLACE FUNCTION is_bookmarks_public(check_user_id UUID)
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT COALESCE((SELECT bookmarks_public FROM profiles WHERE user_id = check_user_id), false);
$$;
GRANT EXECUTE ON FUNCTION is_bookmarks_public(UUID) TO anon, authenticated;

-- ============================================================================
-- SECTION 5: TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS profiles_set_updated_at ON profiles;
CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS profiles_prevent_username_change ON profiles;
CREATE TRIGGER profiles_prevent_username_change BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION prevent_username_change();

DROP TRIGGER IF EXISTS profiles_prevent_self_admin_escalation ON profiles;
CREATE TRIGGER profiles_prevent_self_admin_escalation BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION prevent_self_admin_escalation();

DROP TRIGGER IF EXISTS profiles_validate_username_insert ON profiles;
CREATE TRIGGER profiles_validate_username_insert BEFORE INSERT ON profiles FOR EACH ROW EXECUTE FUNCTION validate_username_not_reserved();

DROP TRIGGER IF EXISTS sections_set_updated_at ON sections;
CREATE TRIGGER sections_set_updated_at BEFORE UPDATE ON sections FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS sections_enforce_limit ON sections;
CREATE TRIGGER sections_enforce_limit BEFORE INSERT ON sections FOR EACH ROW EXECUTE FUNCTION enforce_section_limit();

DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS update_tags_updated_at ON tags;
CREATE TRIGGER update_tags_updated_at BEFORE UPDATE ON tags FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_featured_sections_updated_at ON featured_sections;
CREATE TRIGGER trg_featured_sections_updated_at BEFORE UPDATE ON featured_sections FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trigger_update_tag_usage ON section_tags;
CREATE TRIGGER trigger_update_tag_usage AFTER INSERT OR DELETE ON section_tags FOR EACH ROW EXECUTE FUNCTION update_tag_usage_count();

DROP TRIGGER IF EXISTS trigger_auto_unpublish ON reports;
CREATE TRIGGER trigger_auto_unpublish AFTER INSERT ON reports FOR EACH ROW EXECUTE FUNCTION auto_unpublish_section();

-- Disabled by default, matching the original rules file. Enable if you want
-- automatic stub-profile creation on signup:
-- CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================================
-- SECTION 6: ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE section_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE featured_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- categories: public read only
DROP POLICY IF EXISTS "Public read access for categories" ON categories;
CREATE POLICY "Public read access for categories" ON categories FOR SELECT TO anon, authenticated USING (true);

-- profiles
DROP POLICY IF EXISTS "profiles_select_public" ON profiles;
CREATE POLICY "profiles_select_public" ON profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE USING (auth.uid() = user_id);

-- sections
DROP POLICY IF EXISTS "sections_select_public" ON sections;
CREATE POLICY "sections_select_public" ON sections FOR SELECT
  USING (published = true OR visible = true OR auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id));
DROP POLICY IF EXISTS "sections_insert_own" ON sections;
CREATE POLICY "sections_insert_own" ON sections FOR INSERT
  WITH CHECK (auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id));
DROP POLICY IF EXISTS "sections_update_own" ON sections;
CREATE POLICY "sections_update_own" ON sections FOR UPDATE
  USING (auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id))
  WITH CHECK (auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id));
DROP POLICY IF EXISTS "sections_delete_own" ON sections;
CREATE POLICY "sections_delete_own" ON sections FOR DELETE
  USING (auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id));
DROP POLICY IF EXISTS "Admins can update any section" ON sections;
CREATE POLICY "Admins can update any section" ON sections FOR UPDATE TO authenticated USING (is_admin()) WITH CHECK (is_admin());
DROP POLICY IF EXISTS "Admins can delete any section" ON sections;
CREATE POLICY "Admins can delete any section" ON sections FOR DELETE TO authenticated USING (is_admin());

-- tags: public read
DROP POLICY IF EXISTS "Public read tags" ON tags;
CREATE POLICY "Public read tags" ON tags FOR SELECT TO anon, authenticated USING (true);

-- section_tags — FIXED: translate profile_id -> user_id before comparing to auth.uid()
DROP POLICY IF EXISTS "Anyone can view tags for published sections" ON section_tags;
CREATE POLICY "Anyone can view tags for published sections" ON section_tags FOR SELECT
  USING (EXISTS (SELECT 1 FROM sections WHERE sections.id = section_tags.section_id AND sections.published = TRUE));
DROP POLICY IF EXISTS "Users can view tags for own sections" ON section_tags;
CREATE POLICY "Users can view tags for own sections" ON section_tags FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM sections WHERE sections.id = section_tags.section_id
    AND sections.profile_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  ));
DROP POLICY IF EXISTS "Users can add tags to own sections" ON section_tags;
CREATE POLICY "Users can add tags to own sections" ON section_tags FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM sections WHERE sections.id = section_tags.section_id
    AND sections.profile_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  ));
DROP POLICY IF EXISTS "Users can remove tags from own sections" ON section_tags;
CREATE POLICY "Users can remove tags from own sections" ON section_tags FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM sections WHERE sections.id = section_tags.section_id
    AND sections.profile_id = (SELECT id FROM profiles WHERE user_id = auth.uid())
  ));

-- reports
DROP POLICY IF EXISTS "Authenticated users can submit reports" ON reports;
CREATE POLICY "Authenticated users can submit reports" ON reports FOR INSERT TO authenticated
  WITH CHECK (reporter_user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Users can view their own reports" ON reports;
CREATE POLICY "Users can view their own reports" ON reports FOR SELECT TO authenticated
  USING (reporter_user_id IN (SELECT id FROM profiles WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "Admins can view all reports" ON reports;
CREATE POLICY "Admins can view all reports" ON reports FOR SELECT TO authenticated USING (is_admin());
DROP POLICY IF EXISTS "Admins can update reports" ON reports;
CREATE POLICY "Admins can update reports" ON reports FOR UPDATE TO authenticated USING (is_admin());

-- featured_sections
DROP POLICY IF EXISTS "public_read_featured" ON featured_sections;
CREATE POLICY "public_read_featured" ON featured_sections FOR SELECT USING (true);
DROP POLICY IF EXISTS "admin_insert_featured" ON featured_sections;
CREATE POLICY "admin_insert_featured" ON featured_sections FOR INSERT TO authenticated WITH CHECK (is_admin());
DROP POLICY IF EXISTS "admin_update_featured" ON featured_sections;
CREATE POLICY "admin_update_featured" ON featured_sections FOR UPDATE TO authenticated USING (is_admin());
DROP POLICY IF EXISTS "admin_delete_featured" ON featured_sections;
CREATE POLICY "admin_delete_featured" ON featured_sections FOR DELETE TO authenticated USING (is_admin());

-- bookmarks
DROP POLICY IF EXISTS "Read bookmarks with visibility check" ON bookmarks;
CREATE POLICY "Read bookmarks with visibility check" ON bookmarks FOR SELECT
  USING (auth.uid() = user_id OR is_bookmarks_public(user_id) = true);
DROP POLICY IF EXISTS "Users can create their own bookmarks" ON bookmarks;
CREATE POLICY "Users can create their own bookmarks" ON bookmarks FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete their own bookmarks" ON bookmarks;
CREATE POLICY "Users can delete their own bookmarks" ON bookmarks FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- SECTION 7: STORAGE POLICIES (Supabase Storage — avatars/banners only;
-- gallery images live in Cloudinary and need no storage.objects policy)
-- ============================================================================

DROP POLICY IF EXISTS "storage_avatar_insert" ON storage.objects;
CREATE POLICY "storage_avatar_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'avatars' AND name LIKE 'avatars/' || auth.uid()::text || '-%');
DROP POLICY IF EXISTS "storage_avatar_update" ON storage.objects;
CREATE POLICY "storage_avatar_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'avatars' AND name LIKE 'avatars/' || auth.uid()::text || '-%')
  WITH CHECK (bucket_id = 'Profiles' AND name LIKE 'avatars/' || auth.uid()::text || '-%');
DROP POLICY IF EXISTS "storage_avatar_delete" ON storage.objects;
CREATE POLICY "storage_avatar_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'avatars' AND name LIKE 'avatars/' || auth.uid()::text || '-%');

DROP POLICY IF EXISTS "storage_banner_insert" ON storage.objects;
CREATE POLICY "storage_banner_insert" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'banners' AND name LIKE 'banners/' || auth.uid()::text || '-%');
DROP POLICY IF EXISTS "storage_banner_update" ON storage.objects;
CREATE POLICY "storage_banner_update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'banners' AND name LIKE 'banners/' || auth.uid()::text || '-%')
  WITH CHECK (bucket_id = 'Profiles' AND name LIKE 'banners/' || auth.uid()::text || '-%');
DROP POLICY IF EXISTS "storage_banner_delete" ON storage.objects;
CREATE POLICY "storage_banner_delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'Profiles' AND (storage.foldername(name))[1] = 'banners' AND name LIKE 'banners/' || auth.uid()::text || '-%');

DROP POLICY IF EXISTS "storage_profiles_public_read" ON storage.objects;
CREATE POLICY "storage_profiles_public_read" ON storage.objects FOR SELECT TO public USING (bucket_id = 'Profiles');

-- ============================================================================
-- SECTION 8: VIEWS
-- ============================================================================

CREATE OR REPLACE VIEW public_profiles AS
  SELECT p.id, p.username, p.display_name, p.bio, p.avatar_url, p.banner_url, p.theme, p.updated_at,
    COALESCE(
      json_agg(json_build_object('id', s.id, 'title', s.title, 'blocks', s.blocks, 'position', s.position) ORDER BY s.position ASC)
      FILTER (WHERE s.id IS NOT NULL), '[]'::json
    ) AS sections
  FROM profiles p
  LEFT JOIN sections s ON s.profile_id = p.id AND s.visible = true
  GROUP BY p.id;
GRANT SELECT ON public_profiles TO anon, authenticated;

CREATE OR REPLACE VIEW sections_with_tags AS
  SELECT s.id, s.profile_id, s.title, s.published, s.view_count, s.published_at, s.category_id,
    COALESCE(
      json_agg(json_build_object('id', t.id, 'name', t.name, 'slug', t.slug) ORDER BY t.name)
      FILTER (WHERE t.id IS NOT NULL), '[]'::json
    ) AS tags
  FROM sections s
  LEFT JOIN section_tags st ON st.section_id = s.id
  LEFT JOIN tags t ON t.id = st.tag_id
  GROUP BY s.id;
GRANT SELECT ON sections_with_tags TO anon, authenticated;

CREATE OR REPLACE VIEW tags_with_counts AS
  SELECT t.id, t.name, t.slug, t.description, t.usage_count, t.created_at,
    COUNT(DISTINCT st.section_id) FILTER (WHERE s.published = TRUE) AS published_section_count
  FROM tags t
  LEFT JOIN section_tags st ON st.tag_id = t.id
  LEFT JOIN sections s ON s.id = st.section_id
  GROUP BY t.id;
GRANT SELECT ON tags_with_counts TO anon, authenticated;

-- ============================================================================
-- SECTION 9: TABLE-LEVEL GRANTS (defense in depth alongside RLS)
-- ============================================================================

GRANT SELECT ON categories, tags, sections_with_tags, tags_with_counts TO anon, authenticated;
GRANT SELECT ON section_tags TO anon, authenticated;
GRANT INSERT, DELETE ON section_tags TO authenticated;  -- FIX: original migration only ever granted SELECT, so tagging your own section failed on table privilege alone, before RLS was even consulted
GRANT SELECT ON profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON profiles FROM anon;
GRANT SELECT ON sections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON sections TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON sections FROM anon;
GRANT SELECT ON section_views TO authenticated;
GRANT INSERT ON section_views TO anon, authenticated;
GRANT SELECT, INSERT ON reports TO authenticated;
GRANT UPDATE ON reports TO authenticated;
GRANT SELECT ON featured_sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON featured_sections TO authenticated;
GRANT SELECT, INSERT, DELETE ON bookmarks TO anon, authenticated;

-- ============================================================================
-- SECTION 10: SEED DATA
-- ============================================================================

INSERT INTO categories (name, slug, description, icon, position) VALUES
  ('Gaming', 'gaming', 'Games, mods, shaders, worlds, and gameplay showcases', '🎮', 1),
  ('Art', 'art', 'Digital art, illustrations, and creative work', '🎨', 2),
  ('Photography', 'photography', 'Photography and visual storytelling', '📸', 3),
  ('Collections', 'collections', 'Curated galleries, inspirations, and memories', '🖼️', 4),
  ('Writing', 'writing', 'Stories, essays, journals, and poetry', '✍️', 5),
  ('Design', 'design', 'UI, graphics, branding, and visual design', '🎯', 6),
  ('Lifestyle', 'lifestyle', 'Daily aesthetics, food, fitness, home, and travel', '🌱', 7),
  ('Fashion', 'fashion', 'Outfits, style, lookbooks, and accessories', '👗', 8),
  ('Comics', 'comics', 'Comic books, manga, webcomics, and graphic novels', '📚', 9)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO tags (name, slug, description) VALUES
  ('Anime', 'anime', 'Anime-related content and aesthetics'),
  ('Minimalist', 'minimalist', 'Clean, minimal design'),
  ('Dark Theme', 'dark-theme', 'Dark color schemes'),
  ('Colorful', 'colorful', 'Vibrant and colorful content'),
  ('Photography', 'photography', 'Photo galleries and portfolios'),
  ('Art', 'art', 'Artistic creations and galleries'),
  ('Music', 'music', 'Music content and playlists'),
  ('Gaming', 'gaming', 'Gaming-related content'),
  ('Retro', 'retro', 'Retro and vintage aesthetics'),
  ('Cyberpunk', 'cyberpunk', 'Cyberpunk themes and aesthetics'),
  ('Nature', 'nature', 'Nature and outdoor content'),
  ('Travel', 'travel', 'Travel journals and photography'),
  ('Portfolio', 'portfolio', 'Professional portfolio pages'),
  ('Personal', 'personal', 'Personal pages and bios'),
  ('Creative', 'creative', 'Creative and artistic content'),
  ('Tech', 'tech', 'Technology-related content'),
  ('Design', 'design', 'Design work and showcases'),
  ('Aesthetic', 'aesthetic', 'Aesthetic-focused content'),
  ('Collection', 'collection', 'Curated collections'),
  ('Showcase', 'showcase', 'Project showcases')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO reserved_usernames (username, category) VALUES
  ('gallery', 'app_route'), ('about', 'app_route'), ('login', 'app_route'), ('signup', 'app_route'),
  ('register', 'app_route'), ('settings', 'app_route'), ('dashboard', 'app_route'), ('help', 'app_route'),
  ('terms', 'app_route'), ('privacy', 'app_route'), ('pricing', 'app_route'), ('blog', 'app_route'),
  ('docs', 'app_route'), ('support', 'app_route'), ('explore', 'app_route'), ('search', 'app_route'),
  ('notifications', 'app_route'), ('messages', 'app_route'), ('api', 'app_route'), ('discover', 'app_route'),
  ('discover-list', 'app_route'), ('creators', 'app_route'), ('s', 'app_route'),
  ('koregous', 'roomlet_variant'), ('roomlet', 'roomlet_variant'), ('roomletofficial', 'roomlet_variant'),
  ('officialroomlet', 'roomlet_variant'), ('roomletteam', 'roomlet_variant'), ('roomlethq', 'roomlet_variant'),
  ('roomletapp', 'roomlet_variant'), ('roomletsupport', 'roomlet_variant'), ('roomletadmin', 'roomlet_variant'),
  ('getroomlet', 'roomlet_variant'),
  ('facebook', 'brand'), ('instagram', 'brand'), ('google', 'brand'), ('twitter', 'brand'), ('x', 'brand'),
  ('tiktok', 'brand'), ('discord', 'brand'), ('apple', 'brand'), ('microsoft', 'brand'), ('amazon', 'brand'),
  ('netflix', 'brand'), ('youtube', 'brand'), ('linkedin', 'brand'), ('snapchat', 'brand'), ('reddit', 'brand'),
  ('pinterest', 'brand'), ('whatsapp', 'brand'), ('telegram', 'brand'), ('spotify', 'brand'), ('twitch', 'brand'),
  ('github', 'brand'), ('slack', 'brand'), ('zoom', 'brand'), ('adobe', 'brand'), ('samsung', 'brand'),
  ('sony', 'brand'), ('nvidia', 'brand'), ('openai', 'brand'), ('anthropic', 'brand'), ('meta', 'brand'),
  ('paypal', 'financial'), ('stripe', 'financial'), ('venmo', 'financial'), ('visa', 'financial'),
  ('mastercard', 'financial'), ('cashapp', 'financial'), ('applepay', 'financial'), ('googlepay', 'financial'),
  ('revolut', 'financial'), ('wise', 'financial'),
  ('admin', 'role'), ('administrator', 'role'), ('staff', 'role'), ('moderator', 'role'), ('mod', 'role'),
  ('security', 'role'), ('verified', 'role'), ('official', 'role'), ('team', 'role'), ('system', 'role'),
  ('root', 'role'), ('owner', 'role'), ('founder', 'role'), ('contact', 'role'),
  ('null', 'generic'), ('undefined', 'generic'), ('test', 'generic'), ('user', 'generic'), ('username', 'generic'),
  ('anonymous', 'generic'), ('guest', 'generic'), ('unknown', 'generic'), ('none', 'generic'), ('deleted', 'generic')
ON CONFLICT (username) DO NOTHING;
