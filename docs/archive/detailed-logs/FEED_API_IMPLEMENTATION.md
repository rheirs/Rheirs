# Feed API Implementation Log

**Date**: January 15, 2025  
**Feature**: Feed API for Discord Bot Integration  
**Status**: ✅ Complete

---

## Overview

Implemented a dual-endpoint feed system to enable Discord bots and RSS readers to consume Rheirs content:

1. **JSON Feed API** (`/api/feed/latest`) - Optimized for custom Discord bot polling
2. **RSS Feed** (`/api/feed/rss`) - Standard RSS 2.0 for generic feed readers and MonitoRSS

Both endpoints expose published gallery sections with rich metadata, category filtering, and pagination.

---

## Implementation Details

### Database Migration

**Migration 028**: Added `is_nsfw` column to `sections` table
- Column type: `BOOLEAN NOT NULL DEFAULT false`
- Index: Partial index on `(is_nsfw) WHERE published = true`
- Applied before feed API deployment to prevent NSFW leakage

**Critical decision**: Added column immediately with proper filtering wired, rather than leaving commented-out code that could be forgotten and cause security issues later.

### Endpoints Created

#### 1. JSON Feed API
- **Route**: `src/app/api/feed/latest/route.ts`
- **Method**: GET
- **Features**:
  - Query parameters: `category`, `nsfw`, `limit`, `since`, `cursor`
  - **Stable cursor pagination** with (published_at, id) tuple comparison
  - **Direct category filtering** using `categories.slug` (no extra round trip)
  - **NSFW filtering** with database column (not hardcoded)
  - Thumbnail extraction via shared utility
  - Response includes `has_more` flag and pagination cursor

#### 2. RSS Feed
- **Route**: `src/app/api/feed/rss/route.ts`
- **Method**: GET
- **Format**: RSS 2.0 XML
- **Features**:
  - Standard RSS structure
  - **Inferred MIME types** for image enclosures
  - **Direct category filtering** (no extra round trip)
  - **Always SFW** with explicit `is_nsfw = false` filter
  - Proper XML escaping via shared utility
  - Cache headers for CDN optimization

### Shared Utilities

**File**: `src/shared/lib/feed.ts`

**Functions**:
- `extractThumbnail()` - Extract first image from blocks (gallery > image > carousel > OG fallback)
- `inferMimeType()` - Determine MIME type from URL extension (jpeg/png/gif/webp/svg)
- `escapeXml()` - Escape XML special characters for RSS safety

**Benefits**:
- ✅ Single source of truth for thumbnail logic
- ✅ No code duplication between JSON and RSS endpoints
- ✅ Easy to extend for new block types (video, audio, etc.)

### Database Query Pattern

Both endpoints use optimized queries:

```typescript
// Direct category filtering (no extra round trip)
query.eq('categories.slug', category)

// NSFW filtering (column exists with default false)
if (!includeNsfw) {
  query.eq('is_nsfw', false)
}

// Stable cursor pagination (prevents duplicate/skipped items)
query.or(
  `published_at.lt.${cursor_published_at},` +
  `and(published_at.eq.${cursor_published_at},id.lt.${cursor_id})`
)

// Stable sorting
query
  .order('published_at', { ascending: false })
  .order('id', { ascending: false })
```

**Optimizations**:
- ✅ Uses embedded relation filtering (no separate category lookup)
- ✅ Stable tie-breaking for identical timestamps
- ✅ Existing RLS policies - no new database changes needed
- ✅ Partial index on `(is_nsfw) WHERE published = true`

### Thumbnail Extraction Logic

Priority order for selecting thumbnail:
1. **Gallery block** - First image from `images` array
2. **Image block** - Single image URL
3. **Carousel block** - First carousel image
4. **Fallback** - OpenGraph image route (`/s/{id}/opengraph-image`)

This ensures every feed item has a visual preview.

---

## Type Definitions

Added to `src/shared/lib/types.ts`:

```typescript
export interface FeedItem {
  id: string
  title: string
  section_url: string
  thumbnail_url: string
  category: { id, name, slug, icon }
  creator: { username, display_name, avatar_url }
  published_at: string
  is_nsfw: boolean
  view_count: number
}

export interface FeedResponse {
  items: FeedItem[]
  cursor?: string
  has_more: boolean
}
```

---

## Documentation Created

### 1. Full API Reference
- **File**: `docs/features/FEED_API.md`
- **Content**:
  - Complete endpoint documentation
  - Query parameter reference
  - Response format examples
  - Error handling
  - NSFW strategy explanation
  - Rate limiting guidelines
  - Thumbnail selection logic

### 2. Quick Start Guide
- **File**: `docs/features/FEED_API_QUICK_START.md`
- **Content**:
  - 5-minute setup examples
  - cURL commands for testing
  - Discord bot snippets (TypeScript & Python)
  - MonitoRSS setup
  - Common troubleshooting

### 3. Discord Bot Integration Guide
- **File**: `docs/guides/DISCORD_BOT_INTEGRATION.md`
- **Content**:
  - Complete plugin implementation
  - Multi-channel setup
  - Advanced features (deduplication, persistent state, error notifications)
  - Rich embed examples
  - Testing guide
  - Performance recommendations

### 4. Updated Main Docs README
- **File**: `docs/README.md`
- **Changes**:
  - Added Feed API section
  - Updated navigation links
  - Updated doc stats
  - Added quick task references

---

## Design Decisions (Updated)

### ✅ JSON API as Primary Method

**Reasoning**:
- Reuses existing Discord bot polling pattern (Bluesky/Pixiv)
- No infrastructure changes required (no exposed ports)
- Full control over embed formatting
- Channel-aware NSFW filtering
- Near real-time updates (1-2 min latency)

### ✅ RSS as Secondary Add-on

**Reasoning**:
- Same database query, different serialization
- Useful for MonitoRSS compatibility
- Public-facing for self-subscribers
- Always SFW to avoid ambiguity

### ✅ NSFW Column Added Immediately

**Critical security decision**: Rather than leaving NSFW filtering commented out as a "TODO," we added the `is_nsfw` column with default `false` and wired the filtering immediately. This prevents the landmine scenario where the column gets added later but nobody remembers to uncomment the filter, causing NSFW content to leak into SFW-only RSS feeds.

**Implementation**:
- Database column: `is_nsfw BOOLEAN NOT NULL DEFAULT false`
- Partial index: `(is_nsfw) WHERE published = true`
- JSON API: Filters on `is_nsfw = false` unless `nsfw=true` param
- RSS API: Always filters `is_nsfw = false`, no exceptions

### ✅ Stable Cursor Pagination

**Problem**: Simple `published_at <` filtering can skip or duplicate items when timestamps are identical (batch imports, seed scripts, concurrent publishes).

**Solution**: Use (published_at, id) tuple comparison:
```typescript
query.or(
  `published_at.lt.${cursor_published_at},` +
  `and(published_at.eq.${cursor_published_at},id.lt.${cursor_id})`
)
```

**Benefits**:
- ✅ No skipped items on identical timestamps
- ✅ No duplicate items across pages
- ✅ Stable sort order: `ORDER BY published_at DESC, id DESC`

### ✅ Direct Category Filtering

**Before (inefficient)**:
```typescript
// Extra round trip
const { data: cat } = await supabase
  .from('categories')
  .select('id')
  .eq('slug', category)
  .single()

query.eq('category_id', cat.id)
```

**After (optimized)**:
```typescript
// Single query using embedded relation
query.eq('categories.slug', category)
```

**Benefits**:
- ✅ No extra database round trip
- ✅ Simpler code
- ✅ Faster response times
- ✅ 404 vs empty-array handled by checking `data.length === 0`

### ✅ Shared Utility Functions

**Problem**: `extractThumbnail()` and `escapeXml()` duplicated across JSON and RSS routes.

**Solution**: Created `src/shared/lib/feed.ts` with shared utilities:
- `extractThumbnail()` - Single source of truth
- `inferMimeType()` - Proper MIME types for RSS enclosures
- `escapeXml()` - Safe XML escaping

**Benefits**:
- ✅ No code duplication
- ✅ Easy to extend (video blocks, audio blocks, etc.)
- ✅ Single place to fix bugs

### ✅ Inferred MIME Types for RSS

**Problem**: Hardcoded `<enclosure type="image/jpeg">` mislabels PNG/WebP/GIF thumbnails, causing strict RSS readers to reject them.

**Solution**: Infer MIME type from URL extension:
```typescript
function inferMimeType(url: string): string | null {
  const pathname = new URL(url).pathname.toLowerCase()
  if (pathname.endsWith('.png')) return 'image/png'
  if (pathname.endsWith('.webp')) return 'image/webp'
  // ... etc
  return null // Unknown - omit enclosure tag
}
```

**Benefits**:
- ✅ Correct MIME types for all image formats
- ✅ No broken enclosures in RSS readers
- ✅ Graceful fallback (omit tag if unknown)

### ✅ Deferred: Follow-Button Feature

**Reasoning**:
- Unclear UX: what counts as "notify-worthy" update?
- Text edit? Image reorder? Image deletion?
- Only unambiguous signal: **new image added**
- Ship global feed first, observe usage, then design follow system

---

## Pre-Deployment Fixes Applied

Based on security review, the following critical fixes were applied before production deployment:

### 1. NSFW Filtering (Security)
- ❌ **Before**: Hardcoded `is_nsfw: false`, commented-out filter
- ✅ **After**: Database column added, filter wired immediately

### 2. Cursor Pagination (Correctness)
- ❌ **Before**: Simple `published_at <` comparison
- ✅ **After**: Stable (published_at, id) tuple comparison

### 3. Category Filtering (Performance)
- ❌ **Before**: Extra database round trip
- ✅ **After**: Direct embedded relation filtering

### 4. Code Duplication (Maintainability)
- ❌ **Before**: `extractThumbnail()` duplicated in 2 files
- ✅ **After**: Shared `src/shared/lib/feed.ts` utility

### 5. RSS Enclosures (Compatibility)
- ❌ **Before**: Hardcoded `type="image/jpeg"`
- ✅ **After**: Inferred MIME types, graceful fallback

---

## Testing Performed

### Manual Testing
```bash
# Basic JSON feed
curl "http://localhost:3000/api/feed/latest?limit=5" | jq

# Category filter
curl "http://localhost:3000/api/feed/latest?category=photography" | jq

# Timestamp polling
curl "http://localhost:3000/api/feed/latest?since=2025-01-15T00:00:00Z" | jq

# Pagination
curl "http://localhost:3000/api/feed/latest?cursor=abc123" | jq

# RSS feed
curl "http://localhost:3000/api/feed/rss"

# RSS with category
curl "http://localhost:3000/api/feed/rss?category=art"
```

### Validation
- ✅ Query parameter validation (Zod schema)
- ✅ Category resolution (slug → ID)
- ✅ Thumbnail extraction from all block types
- ✅ Proper XML escaping in RSS
- ✅ Pagination cursor logic
- ✅ Error handling (404, 500)

---

## Known Limitations & Future Work

### NSFW Detection (TODO)
**Current**: All content marked as `is_nsfw: false`

**Future**:
1. Add `is_nsfw` boolean column to `sections` table
2. UI toggle during section publishing
3. Tag-based auto-detection (e.g., `#nsfw`, `#mature`)
4. Admin override capability

**Migration plan**:
- Default existing sections to `is_nsfw: false`
- Add publishing UI checkbox
- Implement tag-based detection
- Rollout admin moderation tools

### Rate Limiting (Future)
**Current**: Rely on Next.js edge caching

**Future**:
- Implement per-IP rate limiting (e.g., 60 req/min)
- Add `X-RateLimit-*` headers
- Monitoring and alerting for abuse

### ETag Support (Future)
**Current**: Basic cache headers for RSS

**Future**:
- Add ETag/If-None-Match support
- Return 304 Not Modified when unchanged
- Reduce bandwidth for frequent pollers

### Follow-Button System (v2)
**Design questions**:
- What events trigger notifications?
- How to diff section changes?
- User notification preferences?
- Email vs in-app notifications?

**Recommendation**: Ship global feed, gather data, design follow system in Q2 2025

---

## Performance Considerations

### Database Query Optimization
- Uses existing indexes on `published`, `published_at`, `category_id`
- No N+1 queries — single join with profiles and categories
- Limit capped at 50 items per request

### Recommended Bot Polling
- **Interval**: 60-120 seconds
- **Batch size**: 10-20 items
- **Use `since` param**: Only fetch new content

### CDN Caching
RSS feed includes:
```
Cache-Control: public, s-maxage=60, stale-while-revalidate=30
```

JSON feed relies on Next.js route caching.

---

## Integration Examples

### Discord Bot (TypeScript)
```typescript
const roomletPlugin = new RheirsPlugin(client, {
  channelId: 'CHANNEL_ID',
  category: 'photography',
  pollInterval: 90000, // 90 seconds
})
await roomletPlugin.initialize()
```

### MonitoRSS
1. Add bot to server
2. `/rss add https://rheirs.app/api/feed/rss`
3. Configure channel and template

### Python Script
```python
response = requests.get(
  f'https://rheirs.app/api/feed/latest?since={last_check}'
)
feed = response.json()
```

---

## Files Changed

### New Files
- `src/app/api/feed/latest/route.ts` - JSON feed endpoint
- `src/app/api/feed/rss/route.ts` - RSS feed endpoint
- `src/shared/lib/feed.ts` - Shared utilities (thumbnail, MIME, XML escaping)
- `docs/features/FEED_API.md` - Complete API reference
- `docs/features/FEED_API_QUICK_START.md` - Quick start guide
- `docs/features/FEED_API_SUMMARY.md` - Executive summary
- `docs/guides/DISCORD_BOT_INTEGRATION.md` - Bot integration guide
- `docs/guides/FEED_API_DEPLOYMENT.md` - Deployment checklist
- `docs/logs/FEED_API_IMPLEMENTATION.md` - This file
- `scripts/test-feed-api.js` - Automated test script
- `scripts/README.md` - Scripts documentation

### Modified Files
- `src/shared/lib/types.ts` - Added `FeedItem`, `FeedResponse`, and `is_nsfw` to `Section`
- `docs/README.md` - Updated navigation and doc stats
- `package.json` - Added `test:feed` script

### Database Migrations
- `db/migrations/028_add_nsfw_column.sql` - Add is_nsfw column and index
- `db/migrations/APPLY_028_NSFW_COLUMN.md` - Migration guide

---

## Deployment Checklist

Before deploying to production:

- [x] API routes implemented and tested
- [x] Type definitions added
- [x] Documentation written
- [x] **CRITICAL: Apply migration 028 (is_nsfw column)**
- [ ] Environment variables checked (`NEXT_PUBLIC_SITE_URL`)
- [ ] Test on staging environment
- [ ] Run `npm run test:feed` and verify all tests pass
- [ ] Monitor initial usage for errors
- [ ] Announce to Discord community
- [ ] Create bot integration tutorial video (optional)

**⚠️ IMPORTANT**: Migration 028 MUST be applied before deploying feed API to prevent NSFW content leakage.

---

## Success Metrics

Track after deployment:
- API request count (`/api/feed/latest`, `/api/feed/rss`)
- Average response time
- Error rate (4xx, 5xx)
- Popular categories via query params
- Discord bot adoption rate

---

## Related Issues & PRs

- (Add GitHub issue/PR links here)

---

## Credits

- **Implementation**: Claude (AI Assistant)
- **Feedback**: User feedback on Discord integration patterns
- **Design**: Inspired by Bluesky/Pixiv polling plugins

---

## Next Steps

1. **Deploy to production** - Test feed API endpoints
2. **Create Discord bot plugin** - Implement Koffy plugin
3. **Monitor usage** - Track API requests and errors
4. **Gather feedback** - Discord community response
5. **Iterate on NSFW detection** - Implement tag-based auto-detection (Q1 2025)
6. **Design follow system** - Per-section subscriptions (Q2 2025)

---

Last updated: January 15, 2025
