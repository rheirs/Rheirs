# Rheirs schema redesign — notes

Covers migrations 001-036, `supabase-sql-rules.sql`, and live-DB introspection
you ran afterward. Three companion files:

- **`VERIFY_CURRENT_STATE.sql`** — run this first. Read-only. Tells you which
  findings below actually apply to your live database.
- **`037_redesign_cleanup.sql`** — run this against your live, already-migrated
  database. Idempotent, safe to re-run, wrapped in one transaction.
- **`SCHEMA_CANONICAL.sql`** — the full clean schema for a *fresh* install
  (staging DB, disaster recovery, onboarding docs). Not for your live DB —
  `CREATE TABLE IF NOT EXISTS` won't retroactively fix already-created tables,
  which is what 037 is for.

Everything below (except where flagged otherwise) was tested by actually
running it — and the original, unfixed versions — against a real local
Postgres with a minimal Supabase `auth`/`storage` mock, not just read by eye.

## ⚠ Still incomplete — no migration file seen for these

Your live `sections` has 22 columns; only 18 are accounted for here (16 from
the migration files, plus `approval_status`/`reviewed_by` below, added from
your constraint dump). `profiles` has 14 live columns against 13 modeled
here. Until the rest are confirmed, don't treat `SCHEMA_CANONICAL.sql` as a
complete mirror of production — it's complete for everything covered by the
uploaded migrations, plus what's below, no more.

**`sections.approval_status`** (draft/pending/approved/rejected) and
**`sections.reviewed_by`** (→ `auth.users`, `ON DELETE SET NULL`) — a content
review workflow with no corresponding migration in what you've shared. I
added both to `SCHEMA_CANONICAL.sql` with the exact `CHECK`/FK from your
constraint dump, but the default and nullability are guesses (marked in the
SQL comments) — I don't know if this interacts with `published` or has its
own RLS policy anywhere. Left completely untouched in `037` since I'd rather
leave it alone than guess at logic I can't see.

**Also unconfirmed:** the bookmarks FK question — my headline finding below
— since the FK-target query wasn't run yet. Worth running when you get a
chance; it's the one piece of `037` that would actually matter to verify
first, since it's rewriting a live constraint.

## Confirmed bugs (reproduced and fixed)

**Bookmarking has very likely never worked.** `bookmarks.user_id` has a
foreign key to `profiles(id)`, but every place that column is actually used —
the RLS policies (`auth.uid() = user_id`) and `is_bookmarks_public()` — treats
it as a `profiles.user_id` value. Those are different UUIDs. I reproduced the
exact insert your app performs (`auth.uid()` as `user_id`) against a table
with the original FK and got a straight foreign-key violation. Fix: point the
FK at `profiles(user_id)` instead — this is a metadata-only change, no data
migration needed, and I confirmed the insert then succeeds (and that a user
still can't insert a bookmark under someone *else's* `user_id`). **This is
built from the migration files, not your live schema — see the box above.**

**Tagging your own section: RLS compared the wrong columns.** All three
`section_tags` owner policies (013) check `sections.profile_id = auth.uid()`.
`profile_id` stores `profiles.id`; `auth.uid()` is `profiles.user_id`. I
compared both for a real row and confirmed the original check evaluates to
`false` for the actual owner. Fixed to translate through `profiles` first,
same pattern migration 014 already uses correctly for sections. Also found
mid-fix: the trigger that updates `tags.usage_count` isn't `SECURITY DEFINER`,
so it runs as the tagging user — who only ever had `SELECT` on `tags` — and
fails independently of the RLS issue. Fixed by marking it `SECURITY DEFINER`,
matching its sibling helper functions.

**`subcategories` is referenced after being dropped.** Migration 010 drops
the table outright ("avoid over-classification... add tags later"). Migration
030 still does `INSERT INTO subcategories (...)`. Nothing in `MIGRATION_ORDER.md`
/ `CLEANUP_DEPRECATED.md` shows it being recreated. Migration 030 wraps
itself in `BEGIN...COMMIT`, so if that INSERT is what actually ran, the
*entire* migration — the Music/Projects removal, the Lifestyle/Fashion add,
the section remapping — would have rolled back together. **Run query 1 and 2
in `VERIFY_CURRENT_STATE.sql` to find out which case you're in** — I can't
see your live DB from here. `037_redesign_cleanup.sql` reaches the correct
end state either way, by re-deriving it rather than assuming 030 committed.

**Categories: a real position collision.** Independent of the above —
migration 030 assigns Fashion `position = 8`, but Design already sits at 8
from migration 008 and 030 never touches it. Not a hard error (no unique
constraint), but two categories tie for display order. Fixed to clean
sequential positions 1-9.

**A user could grant themselves admin.** `profiles_update_own` (rules file)
lets a user update any column on their own row, including `is_admin` — there
was nothing stopping a normal authenticated request from doing
`UPDATE profiles SET is_admin = true WHERE user_id = auth.uid()`. Added a
trigger that blocks changing `is_admin` unless the request carries a
`service_role` JWT. I tested both sides: a direct SQL Editor–style update
(no JWT context at all, like your original `august` bootstrap in 012) still
works; a simulated normal authenticated user self-updating is rejected.

**`is_user_admin(user_id)` (012) has the same id/user_id bug** as the
bookmarks one above (checks `profiles.id = user_id` where `user_id` is
clearly meant to be `auth.uid()`). Every real policy in your migrations
already inlines its own `EXISTS(...)` check instead of calling this function
— I couldn't find a single caller — so it's dead code with a latent bug.
Replaced with one correct `is_admin()` used by every admin policy (reports,
sections, featured_sections), instead of five copies of the same inline
check.

## Worth a second look, but I couldn't fully confirm from files alone

**Table-level grants on `section_tags`/`bookmarks`.** Migration 013 only ever
ran `GRANT SELECT` on `section_tags`, never `INSERT`/`DELETE` — which, on a
bare Postgres install, would block tagging independently of the RLS bug
above. *But* Supabase projects typically get `INSERT`/`UPDATE`/`DELETE`
granted to `authenticated` by default at the project level for new `public`
tables, which I can't see from migration files. Query 5 in
`VERIFY_CURRENT_STATE.sql` checks your actual grants. I added the explicit
`GRANT` in `037_redesign_cleanup.sql` regardless — harmless if redundant,
fixes it if not.

## Dead / redundant things removed

- **`rotation_config`** — confirmed via your introspection query: nothing
  references it (only its own PK and its own CHECK on `mode`). Its own table
  comment already says `[DEPRECATED] No longer used`. Dropped in `037`.
- **`subcategories`** — dropped for good (see above); `sections.subcategory_id`
  dropped too if still present.
- **Three copies of the same "touch updated_at" trigger function**
  (`update_updated_at_column`, `update_featured_sections_timestamp`, and the
  rules file's `set_updated_at`) — collapsed to one, used everywhere.
- **Two view-count functions** (`increment_section_views` from 002-007,
  `increment_view_count` from 011) did almost the same thing under different
  names. Kept one implementation; both names still work in case your app
  calls either.
- **`idx_sections_published_date`** (published, published_at DESC) is a
  strict prefix of `idx_sections_published_feed` (029), which adds an `id`
  tie-breaker over the same leading columns — dropped the older one. Left
  `idx_sections_published_category` and `idx_sections_published_views` alone;
  they don't share a clean superset/subset relationship with the newer
  indexes, so pruning them would've been a guess rather than a fact.
- **`featured_sections.featured_by`**: was `NOT NULL` with an
  `ON DELETE SET NULL` action that could never actually fire (setting NULL
  on a NOT NULL column just fails). Removed the dead `ON DELETE SET NULL` so
  the constraint says what it actually does: you can't delete a profile
  that has featured content.

## Category list as of migration 031

Gaming, Art, Photography, Collections, Writing, Design, Lifestyle, Fashion,
Comics — Music and Projects retired (030), existing sections on those two
remapped to Lifestyle and Design respectively.

## Not touched

`section_views` (kept — 032 explicitly preserves it for future
analytics/ranking even though bookmarks is now primary), `reports`'
`reporter_user_id` pattern (already correct, just a different — also valid —
convention from the `featured_by` fix), all tag helper functions, storage
policies, `create_profile_for_user` / `reorder_sections` / username rules
from `supabase-sql-rules.sql`.
