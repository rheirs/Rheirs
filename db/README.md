# Database (Supabase / Postgres)

Rheirs's database is managed by hand in the **Supabase SQL Editor**. This folder is the history of how it got there, and the rules for changing it.

> Last verified against production: 2026-11-17 (through migration `048`).

## Changing the schema

1. Add a new numbered file to `migrations/` (next number after the highest, e.g. `049_...sql`).
2. Make it **idempotent**: `IF NOT EXISTS`, `CREATE OR REPLACE`, `DROP POLICY IF EXISTS` before `CREATE POLICY`, wrapped in `BEGIN; ... COMMIT;`.
3. Enable RLS on any new table and add explicit policies. With RLS on and no policy, access is denied by default.
4. Run it in the Supabase SQL Editor, **before** deploying code that depends on it, and mention it in the PR.
5. Never edit an applied migration. Add a new one instead.

## What's in this folder

| Path | What it is |
| --- | --- |
| `migrations/037`–`048` | Current, active migrations (applied to production, in order) |
| `migrations/archive/` | Historical migrations `001`–`036`, already applied. Reference only |
| `migrations/docs/` | Old per-migration apply notes (`APPLY_*.md`) |
| `migrations/VERIFY_*.sql`, `*_verify_*.sql` | Read-only diagnostic queries, **not** migrations |
| `migrations/BACKUP_FEATURED_BEFORE_040.sql` | One-off backup taken before featured sections were removed |
| `migrations/SCHEMA_CANONICAL*.sql` | ⚠️ Known incomplete, see below. Don't use for new setups |
| `legacy/`, `supabase-sql-rules.sql` | Pre-redesign setup scripts. Superseded, kept for history |

## ⚠️ There is no verified from-scratch setup yet

`SCHEMA_CANONICAL.sql` does not match production: it predates several columns (production `sections` has 21 columns and `profiles` has 34). A fresh database built from it will be missing things the app expects.

Until a verified snapshot exists, the reliable options are:

- **Contributors:** ask a maintainer for a Supabase dev project, or a schema dump.
- **Maintainers:** generate a real snapshot and commit it as `db/schema.sql`:
  ```bash
  supabase db dump --schema public -f db/schema.sql
  ```
  Once that exists, the canonical files can be deleted and this section replaced with "run `schema.sql`".

## Current schema (production)

All 11 tables in `public` have Row Level Security enabled.

| Table | Purpose |
| --- | --- |
| `profiles` | One per user (`user_id` = auth user). Display info, theme, music, NSFW flags, premium/Stripe fields, onboarding state, `is_admin` |
| `sections` | A profile's sections. Content lives in the `blocks` JSONB column. Publishing + moderation: `published`, `approval_status`, `reviewed_*`, `rejection_reason` |
| `categories` | Gallery categories |
| `tags`, `section_tags` | Tagging |
| `bookmarks` | A user's bookmarked sections |
| `section_views` | View tracking |
| `reports` | Content reports |
| `reserved_usernames` | Usernames that can't be registered |
| `item_index` | One row per image in gallery/image/carousel blocks. Powers the feed and per-image likes |
| `item_likes` | One row per (image, user) like. Counts are denormalized into `item_index.like_count` by trigger |

### Things that will bite you

- **`item_index` is write-protected on purpose.** It has only a public `SELECT` policy (approved, published, visible sections). The Supabase default grants let `anon`/`authenticated` attempt writes, but RLS rejects them. It is written **only** by `syncItemIndex` (`src/shared/lib/feed-item-extraction.ts`) using the **service-role** client. If you write to it with any other client, the write is silently denied.
- **`bookmarks` is private by RLS.** Users can read only their own rows (or a user's rows if that profile has `bookmarks_public`). Never count bookmarks across users with a plain `select`; use the aggregate RPCs `get_section_bookmark_count(uuid)` / `get_section_bookmark_counts(uuid[])`.
- **`item_likes`** policies only allow users to read, insert and delete their own rows, and to like items they can see. Public counts come from `item_index.like_count`.
- **`sections.blocks` is the source of truth for images.** `item_index` is derived from it; if they drift, re-sync (admins can run `POST /api/admin/reindex-items`, repeating with `next_offset` until it returns `null`).

## Functions

`get_section_bookmark_count(uuid)`, `get_section_bookmark_counts(uuid[])` (aggregate-only, `SECURITY DEFINER`), `is_admin(uuid)`, `is_bookmarks_public(uuid)`, plus triggers that maintain `tags.usage_count` and `item_index.like_count`.
