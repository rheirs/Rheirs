# 2026-12-05: Product direction (decided items)

Implements the rows marked **Decided** in the Rheirs Product Direction and Build Plan.

## Apply first
Run `db/migrations/052_labels_and_private_rooms.sql` in Supabase **before deploying**.
It adds `profiles.labels` (max 5, validated by a CHECK constraint) and changes the
default of `sections.visible` to `false` (new rooms private). Existing rooms are untouched.

## What changed
- **Gallery retired:** `/gallery` redirects (308) to `/creators`. Nav, homepage, bookmarks and
  section pages now point at Profiles. Gallery and category pages are removed from the sitemap and robots allow list.
- **Feed, tag/category discovery hidden:** `/feed`, `/discover`, `/discover-list`, `/discover/:tag`
  redirect (307) to `/creators`. Files and APIs stay until the cleanup phase.
- **Categories and content tags:** removed from every live page and from the editor (the submit-to-gallery
  controls are gone, so the category/tag publish dialog is unreachable). Tables and APIs stay.
- **Profiles page:** listing rule is at least 1 public room (`visible = true`) with 3+ items of any
  media (images, gallery/carousel images, audio, embeds). New card (avatar, name, bio, labels, up to 3 room covers),
  search by name or @handle, ordering newest / recently active / shuffle, label filter chips.
- **Profile labels:** up to 5, 2 to 24 chars, lowercase, letters/numbers/spaces/hyphens, profanity filter,
  no links/emails, reserved NSFW/18+ variants. Editor in profile settings with suggestions, validated server-side
  (`PUT /api/profile/labels`) and by a DB constraint. Chips appear for labels used by 5+ listed profiles
  (`LABEL_FILTER_THRESHOLD`), crawlable `/creators/<label>` pages only above the threshold (NSFW excluded), labels feed Person `knowsAbout`.
- **Private by default:** new rooms and the onboarding welcome room are private. The editor shows
  "Only you can see this" with a one-tap "Make public".
- **Profile home view:** profiles with 2+ rooms open on a grid of room cards (the gallery card layout reused);
  one room opens directly. NSFW rooms show no cover.

## Not done (not decided in the plan)
Naming ("Room"/"Section"), profile-level approval and admin unlist, per-image likes, hidden public counts,
RSS delay, NSFW profile gate fix, password reset, listing extras (avatar, label, confirmed email).
