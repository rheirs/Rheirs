# Guestbook block

Run `db/migrations/058_guestbook.sql` in the Supabase SQL Editor before using the block (idempotent). Until then the block shows an empty guestbook and the editor says the notes could not be loaded.

A guestbook is opt-in: the page owner adds a "Guestbook" block. Visitors send a short note (280 characters, optional name, no links, no profanity). By default each note waits for the owner's approval; the block's settings can turn that off. The owner approves or deletes notes inside the block's editor. Notes are not stored with an IP or account; limits are 6 notes an hour per IP, 3 per guestbook, and a guestbook stops taking notes at 100 waiting.

Also in this release: the full-page view (`/username/page-name`) and the share page now use one shared block list (`BlockList`), so locked blocks and guestbooks work there too. Before this, the `/username/page-name` view did not understand locked blocks.

Guestbook blocks cannot be locked with a code (their notes live in their own table).

---

# Block unlock codes ("Require a code")

Unzip over the project root, then:

1. Supabase SQL Editor: run `db/migrations/057_block_locks.sql` FIRST (idempotent). The editor hides the option until it is installed.
2. Deploy. `SUPABASE_SERVICE_ROLE_KEY` must be set in Vercel (already used by account deletion and bookmarks).

How it works: the creator ticks "Require a code to view this block" on a block and picks a code (4 to 64 characters). A database trigger moves the block's content into `block_locks` (no public access) and leaves a placeholder in `sections.blocks`; the code is stored as a bcrypt hash. Visitors see a code field; `POST /api/blocks/unlock` checks the code (rate limited) and returns the block. The code is remembered in the visitor's browser, so a return visit opens it again.

Notes:
- Codes cannot be shown again after saving; changing one means typing a new one.
- Locked blocks are left out of covers, OG images, RSS, sitemap and listings automatically, because those only ever see the placeholder.
- A block's images are still ordinary public URLs once unlocked. This stops casual viewing, not someone who has the link.
- The rate limiter is in memory (per server instance), like the rest of the app's limiter.
- Deleting a page or account also deletes files held in locked blocks.

---

# Phase 0 fixes + rename to Rheirs

Unzip over the project root (same folder layout), then delete these files, which were removed or renamed:

    src/shared/lib/cache/cache-service.test.ts          (stale test, imports exports that no longer exist)
    docs/11-troubleshooting/bugs/ROOMLET_API_CACHE_FIX.md   (renamed to RHEIRS_API_CACHE_FIX.md)
    docs/archive/old-bugs/ROOMLET_API_CACHE_FIX.md          (renamed to RHEIRS_API_CACHE_FIX.md)

Then run `npm install` (package name changed) and redeploy.

## Dashboards (code alone can't do these)
1. Vercel: set `NEXT_PUBLIC_R2_DOMAIN` (e.g. https://assets.example.com), then REDEPLOY.
2. Cloudflare R2 > bucket > Settings > CORS policy: paste scripts/r2-cors.json (now lists the rheirs origins).
3. Supabase > Authentication > URL Configuration: add https://<each domain>/auth/callback to Redirect URLs.
4. Supabase SQL Editor: run db/migrations/056_reserved_rheirs_usernames.sql (reserves rheirs usernames).
5. Optional Turnstile: set NEXT_PUBLIC_TURNSTILE_SITE_KEY in Vercel first, then enable CAPTCHA in Supabase.
6. Renaming the site address (assumed below): rename the Vercel project / add your new domain, set
   NEXT_PUBLIC_SITE_URL, and keep the old roomlet.vercel.app attached so it redirects (it is in the redirect list).

## Rename: what changed
- Every visible "Roomlet" -> "Rheirs": titles, metadata, JSON-LD, RSS, OG cards, manifest, terms, premium and landing copy,
  toasts, scripts, README and the docs folder. Package name is now "rheirs".
- Addresses: roomlet.app -> rheirs.app and roomlet.vercel.app -> rheirs.vercel.app (ASSUMED; change if your real
  domain differs). Emails such as support@rheirs.app are assumed too.
- Internal identifiers: drag-and-drop types and the upload-queue storage name.

## Rename: deliberately NOT changed (would break existing data)
- File storage prefix `roomlet/<user-id>/...` in R2 and Cloudinary, plus the upload-confirm and background ownership
  checks that depend on it. Existing images live under that path. Renaming it needs a bucket migration and rewriting
  every saved image URL in the database, so treat it as its own project.
- Infrastructure names: R2 bucket, Cloudinary preset, `roomlet_variant` category in the database, the stored embed
  type value `'roomlet'` in saved blocks.
- The "roomlet" official account username and the reserved roomlet usernames (both names stay protected).
- GitHub account/repo `roomlet-hq` and the hello.roomlet@gmail.com address (real external accounts).
- Existing logo/OG image files: if any image has the old name drawn into it, it needs a new graphic.

## Kept working for people already using the site
- Saved adult-content and age-verification choices on a device carry over to the new storage names.
- Verified-link codes already pasted into bios (roomlet-verify-...) still pass; new codes use rheirs-verify-.
- The licence/instance check accepts both the old and new addresses until the old ones are retired.

## Phase 0 fixes (from the earlier round, included again so this zip is a complete drop-in)
Uploads (public URL variable, R2 size/type check), page caching, forgot/reset password, Turnstile. Details in the
previous message.
