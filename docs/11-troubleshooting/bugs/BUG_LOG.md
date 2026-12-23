# Bug Log

## Purpose
Track bugs you encounter and fix to build debugging intuition over time.

## Rules for using this

1. **Fill in "Your hypothesis" BEFORE asking Claude/anyone for help.** If you don't have one, write "no idea" — that's still data.
2. **Fill in the rest after the bug is fixed, in your own words.** Don't paste an explanation someone gave you — rewrite it so you'd understand it cold in 3 months.
3. **One entry per bug, newest on top.** Takes 3-5 min per entry, that's the point.

## Template

```
[YYYY-MM-DD] — Short title (feature/area)

Symptom: What you observed. What broke, what error, what looked wrong.

Your hypothesis (before fix): What you guessed was wrong, before looking at the fix.

Actual root cause: What was actually wrong.

Why the fix works: Not just "changed X to Y" — why that change addresses the root cause.

Gap between hypothesis and reality: Where your mental model was off. This is the part that actually improves your debugging over time.

Tags: #typescript #nextjs #supabase #rls #react etc.
```

## Example Entry

```
2026-07-26 — ColorRoles reaction handler firing twice (Discord Bot)

Symptom: Clicking a reaction-role emoji sometimes added and immediately removed the role, or double-toggled it.

Your hypothesis (before fix): Thought it was a Discord API delay causing duplicate reaction events.

Actual root cause: The plugin registered its reaction listener both in the main loader and again inside a per-guild init function, so two listeners were firing per event.

Why the fix works: Removed the duplicate registration in per-guild init and centralized listener setup in one place — now exactly one handler runs per reaction event.

Gap between hypothesis and reality: I was debugging at the "network/timing" layer when the actual bug was at the "how many times is this code even wired up" layer. Next time: before blaming timing/race conditions, grep for how many places register the same listener/handler.

Tags: #discord.js #event-listeners #plugin-lifecycle
```

---

## Entries

### 2026-07-27 — Featured sections RLS policies broken, foreign key mismatch (Database/RLS)

**Symptom:** Feature button added rows to `featured_sections` table successfully, but after page refresh, button still showed "Feature" instead of "Featured". SQL editor could see the rows, but Supabase JS client returned 0 rows with error `PGRST116: Cannot coerce the result to a single JSON object`. Also got foreign key constraint violation error on insert.

**Your hypothesis (before fix):** Thought the query itself was wrong or the button state logic had a bug. Maybe the isFeatured check wasn't using the right columns.

**Actual root cause:** Three separate but related issues:
1. **Missing public read policy**: Migration 026 accidentally dropped the `public_read_featured` SELECT policy when recreating admin policies, so anonymous users couldn't read featured_sections
2. **Wrong column in admin policies**: RLS policies checked `profiles.id = auth.uid()` instead of `profiles.user_id = auth.uid()`, so admin checks always failed
3. **Wrong foreign key reference**: `featured_by` column had foreign key to `profiles(id)` but stored `auth.uid()` values which map to `profiles(user_id)`

**Why the fix works:**
1. Added back `CREATE POLICY "public_read_featured" ON featured_sections FOR SELECT USING (true);` to allow anonymous reads
2. Changed all three admin policies to use `profiles.user_id = auth.uid()` instead of `profiles.id = auth.uid()`
3. Recreated foreign key constraint: `FOREIGN KEY (featured_by) REFERENCES profiles(user_id)` instead of `profiles(id)`

Now anonymous users can read featured sections (needed for section page check and gallery display), admin checks work correctly, and the foreign key constraint accepts auth.uid() values.

**Gap between hypothesis and reality:** Was debugging at the application/query layer when all three bugs were at the database schema layer. The `profiles` table has TWO different ID columns with different purposes:
- `profiles.id` = internal database primary key (UUID)
- `profiles.user_id` = auth.users foreign key, equals auth.uid()

Didn't understand that `auth.uid()` returns the auth user's ID, which maps to `profiles.user_id`, NOT `profiles.id`. Also, when migration 026 used `DROP POLICY IF EXISTS` and then recreated only the admin policies, it accidentally deleted the public read policy without recreating it. Next time: 
1. Check RLS policies FIRST when Supabase returns PGRST116 or empty results
2. Remember profiles.id vs profiles.user_id distinction
3. When dropping and recreating policies, preserve ALL original policies, not just the ones you're fixing

**Tags:** #supabase #rls #postgres #foreign-keys #authentication #migration

---

### 2026-07-26 — ConfirmDialog prop inconsistency (UI Components)

**Symptom:** ConfirmDialog component accepted both `onClose` and `onCancel` props, but different implementations used different prop names. Some dialogs weren't triggering the correct callback, causing close actions to fail.

**Root cause:** Component interface had both `onClose` and `onCancel` props, creating ambiguity. Different parts of the codebase used different prop names for the same action.

**Why the fix works:** Standardized to support both prop names by making the component check for either `onClose || onCancel`, so regardless of which prop the parent passes, the component works correctly. Also added proper `isLoading` prop support.

**Gap:** Assumed it was a logic bug in specific dialog implementations, but it was actually an interface design issue in the shared component. Should check shared component APIs first before debugging individual usages.

**Tags:** #react #typescript #component-api #ui

---

### 2026-07-26 — Reports RLS policy blocking legitimate access (Database/Security)

**Symptom:** Users and admins couldn't access the reports system. Queries returned empty results even though reports existed in the database.

**Root cause:** RLS (Row Level Security) policies on the `reports` table were overly restrictive. The policies didn't grant proper SELECT permissions to admins or allow users to view reports they created.

**Why the fix works:** Updated RLS policies to allow:
1. Admins (with `is_admin = true`) to view all reports
2. Users to view their own reports
3. Report authors to access reports on their content
Added both SELECT and INSERT policies with proper role checks.

**Gap:** Forgot that Supabase RLS blocks queries at the database level BEFORE application code sees them. Was looking for bugs in the API route when the database itself was rejecting the queries. Always check RLS policies when Supabase queries return empty unexpectedly.

**Tags:** #supabase #rls #security #postgres #admin

---

### 2026-07-25 — Admin dashboard 500 error on reports page (API Routes)

**Symptom:** Admin dashboard crashed with 500 error when accessing `/api/admin/dashboard`. Console showed nested fetch errors.

**Root cause:** API route was making nested fetch calls to other API routes (e.g., `/api/admin/dashboard` internally calling `/api/reports`), causing circular dependencies and fetch errors in the Next.js server environment.

**Why the fix works:** Removed nested fetch calls and instead directly called Supabase from the dashboard API route. Server-side code should query the database directly, not make HTTP requests to its own API routes.

**Gap:** Thought API routes could call each other like microservices, but Next.js API routes run in the same process. Nested fetch() from server to server causes issues. Pattern: API routes should query the database directly, not call other API routes.

**Tags:** #nextjs #api-routes #architecture #fetch

---

### 2026-07-25 — TypeScript error in rate limiter (Type Safety)

**Symptom:** Build failed with TypeScript error: "Type 'string | null' is not assignable to type 'string'". Error was in rate limiting code that accessed headers.

**Root cause:** Headers API in Next.js can return `null`, but the rate limiter code assumed headers always return strings. Didn't handle the null case with proper type guards.

**Why the fix works:** Added null checks and type guards: `const ip = headers.get('x-forwarded-for') ?? 'unknown'`. Now the code handles missing headers gracefully by providing a fallback value.

**Gap:** Assumed header values are always present. Reality: headers can be missing, especially in development or behind different proxy configurations. Always handle null/undefined for external data sources (headers, query params, etc.).

**Tags:** #typescript #nextjs #headers #rate-limiting #null-safety

---

### 2026-07-24 — CreatorCard avatar clipping out of banner (CSS/Layout)

**Symptom:** Avatar images on creator cards were being clipped when the banner had `overflow: hidden`. After several debug attempts (adding borders, backgrounds), still couldn't see why avatars were cut off.

**Root cause:** Avatar element was a child of the banner container, which had `overflow: hidden` for rounded corners. This clipped the avatar that was positioned to overflow the banner's bounds.

**Why the fix works:** Moved the avatar element outside the banner container in the DOM hierarchy. Now the banner's `overflow: hidden` doesn't affect the avatar, which can freely overlap the banner edge.

**Gap:** Spent time debugging with visual helpers (borders, backgrounds) instead of checking the DOM structure first. The bug was in parent-child relationship, not styling. Next time: check element hierarchy and overflow context before adding CSS debugging styles.

**Tags:** #css #overflow #layout #react #dom-structure

---

### 2026-07-24 — Gallery block drag-drop, unsaved changes, wrong aspect ratio (Multi-bug)

**Symptom:** Three separate issues in GalleryBlock:
1. Drag-and-drop to reorder images wasn't working
2. "Unsaved changes" warning showed even when no changes were made
3. Images displayed in wrong aspect ratio (was 4:3, needed 3:4 portrait for phone photos)

**Root cause:** 
1. Drag-drop event handlers weren't properly updating the images array
2. Unsaved changes detection was comparing object references, not deep equality
3. Hardcoded aspect ratio didn't match photo content

**Why the fix works:**
1. Fixed drag handlers to properly splice and reorder the images array
2. Changed to deep comparison using JSON.stringify for change detection
3. Updated aspect ratio class from `aspect-[4/3]` to `aspect-[3/4]`

**Gap:** Tackled multiple related issues at once instead of isolating them. Should have debugged each independently. Also, comparing arrays by reference is a common React pitfall - need to remember deep comparison for change detection.

**Tags:** #react #drag-drop #state-management #aspect-ratio #gallery

---

### 2026-07-23 — Section page crash on null view_count (Runtime Error)

**Symptom:** Section page crashed with error "Cannot read property of null" when accessing view_count. Only happened on some sections.

**Root cause:** Database returns `null` for `view_count` on new sections that haven't been viewed yet. Code tried to use view_count without null checking: `section.view_count.toLocaleString()`.

**Why the fix works:** Added null coalescing: `section.view_count ?? 0` before calling `.toLocaleString()`. Now defaults to 0 for sections without views.

**Gap:** Assumed database fields always have values. Reality: nullable fields are nullable for a reason. New records, optional data, or missing migrations can cause nulls. Always add null guards for database fields, even if "they should never be null."

**Tags:** #typescript #null-safety #database #runtime-error

---

### 2026-07-23 — Next.js 15 params Promise breaking pages (Next.js Upgrade)

**Symptom:** Dynamic route pages crashed with error "params is a Promise" after upgrading to Next.js 15.

**Root cause:** Next.js 15 made `params` asynchronous (returns a Promise) in dynamic routes. Old code treated params as a synchronous object: `params.username` instead of `(await params).username`.

**Why the fix works:** Wrapped all param access with `await`:
```typescript
// Before: const { username } = params
// After: const { username } = await params
```
Made page components async and awaited params before accessing properties.

**Gap:** Didn't read Next.js 15 migration guide carefully. Major version upgrades often include breaking API changes. Next time: read changelog and migration docs BEFORE upgrading, not after things break.

**Tags:** #nextjs #async #breaking-change #upgrade #params

---

### 2026-07-23 — OG images not showing in social media previews (Meta Tags)

**Symptom:** When sharing Rheirs links on Twitter/Discord/Facebook, no preview image showed up. Social media debuggers showed broken image URLs.

**Root cause:** OG image generation route returned incorrect image paths. Images were stored in project but the URL returned pointed to wrong location or used wrong protocol (relative vs absolute).

**Why the fix works:** Fixed OG image handler to:
1. Return absolute URLs with full domain
2. Use correct image paths from public folder
3. Handle unpublished sections by returning default OG image

**Gap:** Tested OG tags by looking at page source, but didn't test with actual social media platforms. Social media crawlers are strict about absolute URLs and valid image formats. Always test with Twitter Card Validator or similar tools.

**Tags:** #og-tags #meta-tags #social-media #nextjs #seo

---

### 2026-07-14 — Published sections hidden from gallery when visible=false (RLS Policy)

**Symptom:** Users couldn't publish sections to gallery while hiding them from their profile. When unchecking "Visible on profile", the published section also disappeared from gallery.

**Root cause:** RLS policy on `sections` table blocked ALL queries for `visible = false`, even when `published = true`. The policy was:
```sql
WHERE visible = true OR auth.uid() = owner
```
This meant gallery queries for `published = true` sections were blocked by RLS if `visible = false`.

**Why the fix works:** Updated RLS policy to respect BOTH flags:
```sql
WHERE published = true OR visible = true OR auth.uid() = owner
```
Now sections with `published=true, visible=false` show in gallery but not on profile.

**Gap:** Thought application-level queries were the source of truth, but RLS policies filter rows BEFORE application code sees them. Even a correct query won't return rows if RLS blocks them. When Supabase returns unexpected empty results, check RLS policies FIRST before debugging application queries.

**Tags:** #supabase #rls #postgres #database #security

---

### 2026-07-12 — Dropdown menu not scrollable, items cut off (UI/CSS)

**Symptom:** "Add Block" dropdown menu showed only first few block types. Couldn't scroll to see remaining options. Menu appeared behind other elements.

**Root cause:** Three CSS issues:
1. No `max-height` or `overflow-y` on dropdown
2. `z-index: 10` was too low
3. No click-outside-to-close backdrop

**Why the fix works:**
1. Added `max-h-64 overflow-y-auto` for scrolling
2. Increased to `z-50` to appear above content
3. Added fixed backdrop at `z-40` to close on outside click

**Gap:** Focused on z-index first, but the real issue was the combination of three problems. Should have inspected all CSS properties (height, overflow, position, z-index) systematically instead of trying one fix at a time.

**Tags:** #css #dropdown #z-index #overflow #ui

---

### 2026-07-10 — Carousel drag/swipe unreliable on mobile (Touch Events)

**Symptom:** Touch gestures on carousels competed with browser scrolling. Links opened accidentally after dragging. CarouselBlock had no drag support at all.

**Root cause:** 
1. No `touchAction: 'pan-y'` CSS, so browser's default pan behavior interfered
2. No movement tracking - couldn't distinguish drags from taps
3. Missing `preventDefault()` on touch move events
4. Click handlers fired even after dragging

**Why the fix works:**
1. Added `touchAction: 'pan-y'` to allow vertical scroll while capturing horizontal swipes
2. Track movement distance - only treat as drag if moved >5px
3. Call `preventDefault()` on touchmove to stop browser scroll interference
4. Block click events for 100ms after drag ends
5. Added `onTouchCancel` for proper cleanup

**Gap:** Thought touch events worked like mouse events with simple coordinate tracking. Reality: mobile browsers have complex gesture systems that interfere with custom touch handling. Need `touchAction` CSS property + `preventDefault()` + movement tracking to create custom gestures.

**Tags:** #touch-events #mobile #gestures #carousel #ux

---

### Early Development — TypeScript build errors throughout (Type Safety)

**Symptom:** Multiple build failures with "type X is not assignable to type Y". Most common: Supabase query results couldn't be cast directly to app types.

**Root cause:** Supabase returns loosely typed objects (`{ [x: string]: unknown }`), but app code used strict types (`Section`, `Profile`, etc.). Direct casting caused TypeScript errors.

**Why the fix works:** Used double-cast pattern: `data as unknown as Section`. This is TypeScript's approved way to cast between incompatible types when you know the runtime shape is correct.

**Gap:** Expected Supabase's generated types to match app types perfectly. Reality: database types and application types often diverge. The double-cast pattern is standard practice, not a hack. Learned to trust it as the correct approach for ORM/database type mismatches.

**Tags:** #typescript #supabase #type-casting #build-errors

---

<!-- Newest entries go here, above this line -->

