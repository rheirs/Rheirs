# Rheirs Architecture Map

**Last Updated:** 2026-07-27  
**Status:** ✅ Featured content complete with diversity constraints  
**Tech Stack:** Next.js 15 (App Router) + Supabase + Vercel

---

## 🎯 Quick TL;DR: What Matters Right Now

### Database Schema (What You're Storing)
Your core data structure is:
- **profiles** → **sections** (content blocks) → **categories** + **tags**
- **featured_sections** (manual curation table, Migration 024) - DONE
- **reports** (moderation), **section_views** (tracking), **reserved_usernames** (protection)

**Featured content:** Migration 024 is canonical. Previous 020-022 series was 80% over-engineering (hybrid scoring, mode switching) - all simplified to manual curation with optional expiry.

### Critical Path: Featured Rotation
**Status:** ✅ Complete and Production-Ready  
- ✅ **Database ready** (Migration 024)
- ✅ **Service layer complete** with diversity constraints
- ✅ **Admin API routes complete** (5 endpoints)
- ✅ **Admin UI complete** with drag-and-drop
- ✅ **Gallery integration working**
- ✅ **Anti-bias constraints enforced**

**Diversity Constraints (Prevents Curator Bias):**
- Eligibility: < 10k views (support small artists), no pending reports
- Max 2 sections per creator live in featured
- 30-day creator cooldown (no re-featuring same creator)

**Ready for:** Testing and deployment

---

## 1. Supabase Schema & RLS Policies

### Core Tables & Relationships

```
profiles (user profiles)
  ├── user_id (FK to auth.users)
  ├── is_admin (boolean for admin role)
  └── username (unique, lowercase)

sections (content blocks)
  ├── profile_id → profiles.id
  ├── category_id → categories.id
  ├── published (boolean)
  ├── visible (boolean - profile visibility)
  ├── blocks (JSONB array)
  └── last_featured_at (timestamp)

featured_sections (manual curation - Migration 024)
  ├── section_id → sections.id (UNIQUE)
  ├── priority (display order, 0=top)
  ├── featured_at (timestamp)
  ├── featured_until (optional expiry, NULL=never expires)
  └── featured_by → profiles.id (admin who featured it)

categories (gallery categories)
  ├── slug, name, icon
  └── position (display order)

tags (discovery system)
  └── usage_count (auto-updated)

section_tags (many-to-many)
  ├── section_id → sections.id
  └── tag_id → tags.id

reports (content moderation)
  ├── section_id → sections.id
  ├── reporter_user_id → profiles.id
  ├── reason (enum: spam, harassment, adult_content, violence, copyright)
  └── status (enum: pending, reviewed, resolved, dismissed)

section_views (view tracking)
  ├── section_id → sections.id
  ├── viewer_ip (with cooldown)
  └── view_date (UNIQUE per section+ip+date)

reserved_usernames (protection table)
  └── username (lowercase, unique)
```

### Critical RLS Policies

**sections table:**
- `sections_select`: Published sections OR visible sections OR own sections (enables publish-to-gallery while hiding from profile)
- `admin_update_featured`: Admins can update any section (for moderation)
- `admin_delete_featured`: Admins can delete any section

**featured_sections table (Migration 024):**
- `public_read_featured`: Anyone can read (needed for gallery)
- `admin_insert_featured`: Only admins can add
- `admin_update_featured`: Only admins can update (priority reordering)
- `admin_delete_featured`: Only admins can remove

**reports table:**
- Anyone (anon/authenticated) can INSERT
- Only admins can SELECT/UPDATE
- Auto-unpublish trigger at 5 pending reports

**tags system:**
- Public can read tags/section_tags for published sections
- Users can add/remove tags to their own sections only

### Migration History (Featured Content)

- **020-022 (Archived, never applied)**: Over-engineered with mode switching, hybrid scoring, engagement tracking
- **023 (Archived)**: Cleanup migration (only needed if you ran 020 series)
- **024 (Current)**: Simplified to manual curation with optional expiry - **canonical version**

**Key Insight**: Migration 024 is the production-ready implementation. Previous 020 series was 80% unnecessary complexity and was archived before being applied to production.

---

## 2. Data Flow Tracing

### Profile/Section/Featured Data Flow

```
Database (Supabase)
  ↓ (RLS filtered)
Service Layer
  ├── featuredContentService.getFeaturedSections()
  │   ├── Queries featured_sections JOIN sections JOIN profiles JOIN categories
  │   ├── Auto-filters: published=true, featured_until >= NOW()
  │   └── Returns PublishedSection[] type
  │
  └── Direct Supabase queries (most routes)
      └── getSupabaseClient() / getSupabaseServerClient()
  ↓
API Routes / Server Components
  ├── /api/sections/publish → Updates sections table
  ├── /api/admin/featured/* → Manages featured_sections (✅ IMPLEMENTED)
  └── /(public)/gallery/page.tsx → Calls featuredContentService
  ↓
UI Components
  ├── GalleryGrid - Displays sections
  ├── CinemaCarousel - Featured sections carousel
  └── ProfileCard - User profile with sections
```

### Supabase Client Instantiation Patterns

**3 Client Types:**

1. **Public Read (Server Components)** - `src/shared/lib/supabase.ts`
   - `getSupabaseClient()` - anon key only, no cookies
   - Used for: Public pages (profiles, gallery, sections)
   - Never cached at module scope (prevents cross-request leaks)

2. **Authenticated (Route Handlers/Server Actions)** - `src/shared/lib/supabase-server.ts`
   - `getSupabaseServerClient()` - reads/writes cookies for session
   - **BREAKING**: Next.js 15 - must await (cookies() now async)
   - Used for: API routes, mutations, auth checks

3. **Browser (Client Components)** - `src/shared/lib/supabase-browser.ts`
   - `getSupabaseBrowserClient()` - singleton for browser
   - Used for: Client-side mutations, real-time subscriptions

**Pattern Consistency:** ✅ Clean separation, no mixing of client types

---

## 3. Entry Points & Route Structure

### App Router Structure

**Public Routes** `/(public)/`
- `/` - Homepage (recent sections)
- `/gallery` - Gallery grid with featured/recent/all sections
- `/gallery/[category]` - Category-filtered gallery
- `/discover-list` - List view of all sections
- `/creators` - Creator discovery page
- `/[username]` - User profile (dynamic route)
- `/[username]/[section]` - Section detail page (slug-based)
- `/s/[sectionId]` - Section by UUID (direct link)

**Auth Routes** `/(auth)/`
- `/login` - Sign in
- `/signup` - Registration

**Protected Routes** `/(dashboard)/`
- `/dashboard` - User dashboard (section editor)
- `/admin/reports` - Admin moderation panel
- `/admin/featured` - Admin featured content management

**API Routes** `/api/`
```
/api/
├── admin/
│   ├── reports/          [GET] List reports
│   ├── reports/[id]      [PATCH] Update report status
│   ├── sections/[id]     [PATCH] Unpublish/publish, [DELETE] Delete section
│   ├── featured/         [POST, GET] Add to featured, list featured
│   ├── featured/[id]     [DELETE] Remove from featured
│   ├── featured/reorder  [PUT] Reorder priorities
│   ├── featured/refresh-cache [POST] Clear cache
│   └── notify/           [POST] Send email notifications (TODO: not implemented)
├── gallery/
│   └── categories/       [GET] List categories
├── profile/              [PATCH] Update profile
├── reports/              [POST] Submit report
├── sections/
│   ├── /                 [POST] Create section, [PUT] Update section
│   ├── [id]/             [DELETE] Delete section
│   └── publish/          [POST] Publish section, [DELETE] Unpublish
├── tags/
│   ├── /                 [GET] Search tags
│   └── popular/          [GET] Get popular tags
├── upload/
│   ├── avatar/           [POST] Upload avatar
│   ├── banner/           [POST] Upload banner
│   ├── gallery/          [POST] Upload gallery images
│   └── audio/            [POST] Upload audio files
├── views/
│   └── track/            [POST] Track section view (with IP cooldown)
└── revalidate/           [POST] On-demand ISR revalidation
```

**Edge Runtime Routes** (OG Image Generation)
- `/[username]/opengraph-image` - Profile OG image
- `/[username]/[section]/opengraph-image` - Section OG image
- `/s/[sectionId]/opengraph-image` - Section by ID OG image

---

## 4. Critical Paths Documentation

### Auth Flow

**Admin Auth** (2 implementations - inconsistent):

1. **New Pattern** `src/shared/lib/auth/admin-auth.ts`
   - `checkAdminRole()` - Returns `{ isAdmin, userId, error }`
   - `requireAdminRole()` - Throws if not admin
   - Checks: `user.app_metadata?.role === 'admin'`
   - Used in: Featured content API routes, future admin features

2. **Legacy Pattern** `src/shared/lib/admin.ts`
   - `isAdmin()` / `isAdminBrowser()` - Returns boolean
   - Queries: `profiles.is_admin` column from database
   - Used in: Existing admin routes (reports, sections)

**⚠️ RISK FLAG**: Two different admin auth patterns coexist. Featured content will need admin auth but it's unclear which pattern to use.

**Recommendation:** Standardize on `admin-auth.ts` (JWT claims, no extra database query).

**Regular User Auth:**
- Supabase Auth with JWT tokens
- Session stored in cookies (httpOnly, secure)
- `auth.getUser()` in API routes / server components

### OG Image Generation Pipeline

**Flow:**
```
Next.js request → Edge Runtime route → GET handler
  ↓
1. Fetch data via getSupabaseClient() (public read)
2. Extract banner/preview image from blocks
3. Priority: section image → profile banner → generated card
4. Return new ImageResponse(JSX, { width: 1200, height: 630 })
```

**3 OG Image Routes:**
- `[username]/opengraph-image` - Shows profile banner or generated card with name/bio
- `[username]/[section]/opengraph-image` - First image from blocks → profile banner → generated
- `s/[sectionId]/opengraph-image` - Same as above but by UUID

**Cache:** Handled by Next.js (static export at build, ISR revalidation)

### Featured Rotation Logic

**Current Implementation** (Manual Curation - Migration 024):

```typescript
// Fetch featured (auto-filters expired)
featuredContentService.getFeaturedSections({ limit: 10 })
  ↓
Query featured_sections table WHERE:
  - sections.published = true
  - (featured_until IS NULL OR featured_until >= NOW())
ORDER BY priority ASC

// Add featured (admin only)
featuredContentService.addToFeatured(sectionId, userId, priority?, expiryHours?)
  ↓
- Validates section exists and published
- Calculates priority (manual or auto-append)
- Calculates featured_until if expiryHours provided
- Inserts into featured_sections
- Updates sections.last_featured_at
- Invalidates cache (in-memory cache with TTL)

// Remove featured
featuredContentService.removeFromFeatured(sectionId)

// Reorder (drag-and-drop)
featuredContentService.reorderFeatured(sectionIds[])
  → Updates priority values: priority[i] = index i
```

**Cache Invalidation:**
- In-memory cache (`cache-service.ts`)
- Pattern-based invalidation: `featured:*`
- Invalidates on: add, remove, reorder operations
- TTL: 60 seconds default

**Integration Points:**
- ✅ `gallery/page.tsx` - Calls featuredContentService.getFeaturedSections()
- ✅ Admin UI (`/admin/featured`) - Full management interface
- ✅ API routes (`/api/admin/featured/*`) - 5 endpoints for CRUD operations
- ✅ Navbar - Admin link to featured management

---

## 5. Featured Content Service Deep Dive

### What Calls It?
- `src/app/(public)/gallery/page.tsx` - Main gallery page (only current consumer)

### What It Depends On?
- `getSupabaseServerClient()` - Database queries
- `cache-service.ts` - In-memory caching with TTL
- `types.ts` - `PublishedSection`, `FeaturedOptions` types
- RLS policies on `featured_sections` table (Migration 024)

### What's Implemented vs Stubbed?

**✅ Fully Implemented:**
- `getFeaturedSections(options)` - Fetch curated list with expiry filtering
- `addToFeatured(sectionId, userId, priority?, expiryHours?)` - Add with diversity constraints
  - Eligibility checks: < 10k views, no pending reports  
  - Diversity checks: Max 2 per creator, 30-day cooldown
- `removeFromFeatured(sectionId)` - Remove from featured
- `reorderFeatured(sectionIds[])` - Update display order
- Cache invalidation on mutations
- Authorization via `admin-auth.ts` (requireAdminRole)
- **Admin API routes** (5 endpoints)
  - POST `/api/admin/featured` - Add to featured
  - DELETE `/api/admin/featured/:id` - Remove from featured
  - PUT `/api/admin/featured/reorder` - Reorder priorities
  - POST `/api/admin/featured/refresh-cache` - Clear cache
  - GET `/api/admin/featured` - List all featured
- **Admin UI components** at `/admin/featured`
  - Featured list with drag-and-drop reordering
  - Add section modal with eligibility filtering
  - Expiry time selector (None, 24h, 3 days, 1 week)
  - Remove confirmation dialog
  - Visual constraint indicators
- **Gallery integration**
  - Featured sections display correctly
  - Auto-filters expired items
  - Cache invalidates on mutations

**⚠️ Optional Future Enhancements:**
- Show curator name in gallery UI ("Curated by @username")
- Featured section analytics
- Cache warming (method exists but not used)

---

## 6. Risk Flags

### Dead/Unclear Code
- ✅ **None detected** - Previous over-engineered migrations (020 series) were properly archived and never applied to production

### Inconsistent Patterns
- ⚠️ **Admin Auth**: Two implementations (`admin-auth.ts` checks app_metadata.role, `admin.ts` checks profiles.is_admin)
  - Reports/sections use `profiles.is_admin` (database query)
  - Featured service uses neither yet (will need to choose)
  - **Recommendation**: Standardize on `admin-auth.ts` (JWT claims, no database query)

- ⚠️ **Supabase Client Usage**: Mostly consistent, but some edge cases
  - Most routes correctly use `getSupabaseServerClient()` for auth
  - Public pages correctly use `getSupabaseClient()` for anon reads
  - No misuse detected ✅

### TODOs in Critical Paths
- `api/admin/notify/route.ts:84` - Email integration not implemented (Resend recommended)
- `api/reports/route.ts:130` - Admin email notifications on 5+ reports (not implemented)

**Impact**: Admins won't get notified of flagged content automatically

### Migration Conflicts/Incomplete Features
- ⚠️ **Migration 017 Missing**: Gap in numbering (skipped, no issue)

- ✅ **Migration History Clean**: 024 is canonical, previous 020 series properly archived

- ✅ **Featured Content Complete**: Database ready (Migration 024), API routes implemented, admin UI functional

### Caching Strategy Risks
- **ISR Revalidation**: 60-second TTL on all public pages
  - On-demand via `/api/revalidate` (rate limited: 10/min per user)
  - Risk: If cache invalidation fails, stale data for up to 60 seconds
  
- **Featured Content Cache**: In-memory only (not persisted)
  - Risk: Cache lost on server restart (minor - rebuilds on first request)
  - Risk: Multiple Vercel instances = inconsistent caches (acceptable for this use case)

### Security Observations
- ✅ RLS policies correctly implemented
- ✅ Rate limiting on reports (5 reports = auto-unpublish)
- ✅ View tracking with IP cooldown (1 view per IP per section per day)
- ✅ Reserved usernames protected (database table + client validation)
- ✅ Profanity filtering integrated (usernames, display names, bios, section titles)
- ⚠️ Admin routes check `is_admin` database field, not app_metadata (extra query, but functional)

---

## 7. What Changed: The Featured Content Simplification

### Original Plan (Abandoned)
- 56 tasks across 3 parallel strategies
- Hybrid algorithmic scoring (view count + recency + engagement)
- Time-based rotation with fallback logic
- Mode switching infrastructure
- Engagement tracking (unique visitors, time on page)
- Rotation configuration table

### Why We Simplified
**The Problem:** "Featured" is an **editorial decision** requiring human judgment about quality, brand fit, and diversity. Algorithms can't measure:
- Is this well-made and on-brand?
- Do we already have too many similar featured items?
- Is this representative of what we want Rheirs to look like?

**The Real Issue:** Stale content sitting forever (a simple staleness problem, not a complex ranking problem).

**The Solution:** Manual curation with optional expiry. That's it.

### Final Implementation (Migration 024)
- Manual selection by admin
- Optional expiry timestamp as safety net
- Priority-based ordering (drag-and-drop)
- Auto-filter expired items on fetch
- 12 tasks instead of 56 (80% reduction in complexity)

---

## 8. File Structure Map

### Active Files (In Production Use)

```
src/features/gallery/services/
  └── featured-content-service.ts        ✅ Core service

src/shared/lib/
  ├── auth/admin-auth.ts                 ✅ Authorization (NEW pattern)
  ├── admin.ts                           ✅ Authorization (LEGACY pattern)
  ├── cache/cache-service.ts             ✅ Cache abstraction
  └── validation/featured-rotation-schemas.ts  ✅ Validation

db/migrations/
  ├── 001_block_based_sections.sql       ✅ Core schema
  ├── 002-007_gallery_discovery_combined.sql  ✅ Gallery + discovery
  ├── 008-019_*.sql                      ✅ Features (categories, tags, reports, etc.)
  └── 024_featured_content_curation.sql  ✅ Featured content (canonical)

docs/logs/
  └── FEATURED_CONTENT_SIMPLIFICATION.md ✅ Why we simplified
```

### Archived Files (Never Applied to Production)

```
db/migrations/archive/
  ├── 020_*.sql                          ✅ Over-engineered (never applied, superseded by 024)
  ├── 021_featured_sections_rls.sql      ✅ Incorporated into 024
  ├── 022_*.sql                          ✅ Premature optimization (never applied)
  └── 023_cleanup_featured_APPLY_ME.sql  ✅ Cleanup helper (only needed if you ran 020 series)
```

**Note:** These files are archived for historical reference only. They were never applied to the production database.

---

## 9. Next Steps (Optional Enhancements)

### Featured Content Enhancements
- [ ] Show curator name in gallery UI ("Curated by @username")
- [ ] Multiple curator support with different constraints
- [ ] Featured section analytics (track performance)
- [ ] Category diversity constraints (max N per category)
- [ ] Bulk operations (remove all expired, etc.)

### General Improvements

### 🟢 Strengths
- Clean separation of concerns (features/, shared/, app/)
- Proper RLS implementation with minimal overly permissive policies
- ISR + on-demand revalidation strategy is sound
- Edge runtime for OG images is appropriate use case
- No cross-contamination of Supabase client types
- Featured content service is well-architected with anti-bias constraints
- Admin UI follows existing patterns and styling

### 🟡 Areas for Improvement
- Email notifications stubbed (low priority)
- Cache warming method exists but unused (low priority)
- Could add curator visibility in gallery UI (future enhancement)

### 🟢 No Critical Blockers
- Featured content system is complete and ready for testing
- All core features implemented and functional
- Anti-bias constraints prevent curator favoritism
- Clear path forward for future enhancements

---

## Summary

**Overall Status:** 🟢 Production-ready, featured content complete

**What Works:**
- Database schema is production-ready
- Service layer is complete with diversity constraints
- Admin API routes fully implemented (5 endpoints)
- Admin UI complete with drag-and-drop
- Gallery integration is working
- RLS policies are correct
- Cache strategy is appropriate
- Anti-bias constraints prevent curator favoritism

**What's Missing:**
- Nothing critical - feature is complete

**Ready for:** Testing and deployment (1-2 hours testing recommended)

**Key Features:**
- Manual curation with optional expiry
- Eligibility filtering (< 10k views, no pending reports)
- Diversity constraints (max 2 per creator, 30-day cooldown)
- Drag-and-drop reordering
- Cache invalidation on mutations
- Clear admin interface