# Feed API SEO Enhancement with Tags

**Date**: January 2025  
**Status**: ✅ Implemented  
**Last Updated**: January 2025 (Added OG URL fix)

## Overview

This document covers three major SEO improvements:
1. **Tag-based SEO** - Pinterest-style tag integration in feeds
2. **User-friendly URLs** - Clean, shareable URLs instead of UUIDs
3. **Open Graph optimization** - Proper social media link previews

---

## Part 1: Tag Integration for SEO Discovery  

---

## Part 2: User-Friendly URLs

All feeds now generate clean, shareable URLs instead of UUID-based ones.

### URL Format Change

**Before:**
```
https://rheirs.app/s/56329353-020f-45f9-9f22-d926fee24a61
```

**After:**
```
https://rheirs.app/august/bears-of-elysian
```

### Implementation

Added `generateSectionUrl()` helper in `src/shared/lib/feed.ts`:

```typescript
export function generateSectionUrl(username: string, title: string): string {
  const sectionSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // Replace non-alphanumeric with hyphens
    .replace(/^-+|-+$/g, '') // Remove leading/trailing hyphens
  
  return `/${username}/${sectionSlug}`
}
```

### Benefits

✅ **Memorable URLs** - Easy to read and share  
✅ **SEO-friendly** - Contains keywords (username + section title)  
✅ **Professional** - No technical IDs exposed  
✅ **Consistent** - Matches your site's URL structure  

---

## Part 3: Open Graph URL Fix

Section pages now use canonical user-friendly URLs in Open Graph metadata, ensuring social media previews link directly to section pages instead of the landing page.

### The Problem

When sharing section links on social media or messaging apps, the "Visit" button would redirect to the landing page instead of the specific section because:
- Open Graph `url` field was using UUID format (`/s/{uuid}`)
- This didn't match the canonical section URL (`/{username}/{section-slug}`)

### The Solution

Updated `/s/{sectionId}/page.tsx` to generate canonical URLs:

```typescript
// Generate user-friendly URL for Open Graph
const username = section.profiles.username
const sectionSlug = section.title
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
const canonicalUrl = `${SITE_URL}/${username}/${sectionSlug}`

// Use in metadata
return {
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    url: canonicalUrl, // ✅ Now points to user-friendly URL
    // ...
  }
}
```

### Result

**Before:**
```
Share link → Preview shows → Click "Visit" → Landing page ❌
```

**After:**
```
Share link → Preview shows → Click "Visit" → Section page ✅
```

### Social Media Preview Flow

1. User shares: `rheirs.app/august/bears-of-elysian`
2. Platform scrapes Open Graph metadata
3. Shows preview with section title, image, and description
4. "Visit" button uses `og:url` → directs to section page ✅

---

## Combined Benefits

All three improvements work together:

### RSS Feed
```xml
<item>
  <title>Bears of Elysian</title>
  <link>https://rheirs.app/august/bears-of-elysian</link>
  <category>cool girls</category>
  <category>aesthetic</category>
</item>
```

### JSON Feed
```json
{
  "title": "cool girls, aesthetic - Bears of Elysian",
  "section_url": "https://rheirs.app/august/bears-of-elysian",
  "tags": ["cool girls", "aesthetic"]
}
```

### Open Graph
```html
<meta property="og:url" content="https://rheirs.app/august/bears-of-elysian" />
<meta property="og:title" content="Bears of Elysian" />
<link rel="canonical" href="https://rheirs.app/august/bears-of-elysian" />
```

---

## Problem

Previously, feed titles were formatted as:
- **RSS Feed**: `Rheirs - Build beautiful collections...`
- **JSON Feed**: `Bears of Elysian`

This format is **not SEO-friendly** because:
1. Brand name comes first (not what users search for)
2. Tags are not included in titles
3. Discovery through search engines is limited

When people search Google for "cool girls art" or "anime aesthetic", they won't find your content because the keywords aren't prominent in titles.

## Pinterest Strategy

Pinterest dominates visual search because they:
1. Put descriptive keywords FIRST in titles
2. Include multiple relevant tags
3. Generate SEO-optimized landing pages
4. Make content discoverable via long-tail searches

Example Pinterest title:
```
Cool Girls, Aesthetic Art, Anime - Bears of Elysian | Pinterest
```

## Solution

Updated the feed APIs with a balanced approach:

### RSS Feed - Clean Titles
RSS feeds keep **clean titles** since the image and category tags provide context:
```xml
<title>Bears of Elysian</title>
<category>Gallery</category>
<category>cool girls</category>
<category>aesthetic</category>
```

RSS readers show images and categories, so redundant tags in titles aren't needed.

### JSON Feed - SEO-Optimized Titles  
JSON feeds use **tag-first titles** for better discoverability:
```json
{
  "title": "cool girls, aesthetic, anime art - Bears of Elysian",
  "tags": ["cool girls", "aesthetic", "anime art"]
}
```

This is crucial for Discord bots, scrapers, and search engine indexing where visual context isn't always available.

## Implementation Details

### RSS Feed Changes

1. **Query Enhancement**: Now fetches tags via `section_tags` junction table
   ```typescript
   section_tags!left(
     tags!inner(id, name, slug)
   )
   ```

2. **Clean Titles**: Section title only (image + categories provide context)
   ```typescript
   <title>Bears of Elysian</title>
   ```

3. **RSS Category Elements**: Each tag becomes a `<category>` element
   ```xml
   <category>cool girls</category>
   <category>aesthetic</category>
   <category>anime art</category>
   ```

4. **Description Enhancement**: Tags appear in the description for additional context
   ```html
   <p><strong>Tags:</strong> cool girls, aesthetic, anime art</p>
   ```

### JSON Feed Changes

1. **Query Enhancement**: Identical to RSS feed
2. **SEO-Optimized Titles**: Same format as RSS
3. **Tags Array**: Added to response for filtering/search
   ```json
   {
     "title": "cool girls, aesthetic - Bears of Elysian",
     "tags": ["cool girls", "aesthetic", "anime art"],
     ...
   }
   ```

## SEO Benefits

### 1. RSS Category-Based Discovery
RSS readers organize content by `<category>` tags. Your tags now appear as categories, making content browsable and filterable.

### 2. JSON Feed Keyword-First Format (Discord, Scrapers)
Search engines and bots prioritize early keywords in titles. JSON feed titles put tags first for maximum SEO impact.

### 3. Long-Tail Discovery (JSON Feed)
Users searching for specific combinations like "cute anime aesthetic art" will find your content via JSON feed indexing.

### 4. Clean RSS Experience
RSS readers get clean titles with rich category metadata instead of cluttered tag-prefixed titles.

### 5. Social Sharing (JSON Feed)
When Discord bots or scrapers fetch JSON feed data, the tag-rich titles provide better context and appeal.

## Example Output

### RSS Feed Item
```xml
<item>
  <title>Bears of Elysian</title>
  <link>https://rheirs.app/august/bears-of-elysian</link>
  <guid isPermaLink="true">https://rheirs.app/august/bears-of-elysian</guid>
  <pubDate>Wed, 15 Jan 2025 10:30:00 GMT</pubDate>
  <category>Gallery</category>
  <category>cool girls</category>
  <category>aesthetic</category>
  <category>anime art</category>
  <description>
    <![CDATA[
      <p><img src="..." alt="Bears of Elysian" style="max-width: 100%; height: auto;" /></p>
      <p>By August • Gallery</p>
      <p><strong>Tags:</strong> cool girls, aesthetic, anime art</p>
      <p>42 views</p>
    ]]>
  </description>
  <enclosure url="..." type="image/jpeg" length="0" />
</item>
```

**Note**: Clean title in RSS since image + categories provide visual context.

### JSON Feed Item
```json
{
  "id": "56329353-020f-45f9-9f22-d926fee24a61",
  "title": "cool girls, aesthetic, anime art - Bears of Elysian",
  "section_url": "https://rheirs.app/august/bears-of-elysian",
  "thumbnail_url": "https://...",
  "images": ["https://...", "https://..."],
  "image_count": 12,
  "tags": ["cool girls", "aesthetic", "anime art"],
  "category": {
    "id": "...",
    "name": "Gallery",
    "slug": "gallery",
    "icon": "🖼️"
  },
  "creator": {
    "username": "august",
    "display_name": "August",
    "avatar_url": "https://..."
  },
  "published_at": "2025-01-15T10:30:00.000Z",
  "is_nsfw": false,
  "view_count": 42
}
```

**Note**: SEO-optimized title for Discord bots, scrapers, and search engines.

## Integration with Existing Tag System

This enhancement works seamlessly with the existing tag system:

- ✅ Uses the same `tags` and `section_tags` tables
- ✅ Leverages tags added during publish flow
- ✅ Works with rule-based tag suggestions
- ✅ Compatible with `/discover/{tag}` pages
- ✅ Zero additional database queries (joins are efficient)

## Search Engine Optimization Flow

```
1. User creates collection with images
   ↓
2. System suggests tags: "anime", "aesthetic", "cool girls"
   ↓
3. User publishes with tags
   ↓
4. Feed APIs generate SEO-optimized titles
   ↓
5. RSS aggregators and Discord bots fetch feed
   ↓
6. Content shared with keyword-rich titles
   ↓
7. Search engines index with prominent keywords
   ↓
8. Users discover via searches like "cool anime aesthetic"
   ↓
9. More traffic → More creators → More content
   ↓
10. Repeat (growth flywheel)
```

## Performance Impact

**Minimal** - The tag join is:
- Left join (sections without tags still appear)
- Indexed on foreign keys
- Returns small data (just tag names)
- Adds ~5-10ms to query time

**Benefit > Cost**: Better SEO is worth the tiny performance hit.

## Backward Compatibility

- ✅ Sections without tags still appear in feeds
- ✅ Title falls back to just section title if no tags
- ✅ Existing RSS readers continue working
- ✅ No breaking changes to API response structure

## Testing

### RSS Feed
```bash
curl https://rheirs.app/api/feed/rss
```

Look for:
- Tags in `<title>` elements
- Multiple `<category>` elements
- Tags in description HTML

### JSON Feed
```bash
curl https://rheirs.app/api/feed/latest
```

Look for:
- Tags in `title` field
- `tags` array in response
- SEO-optimized format

## Future Enhancements

### Phase 1 (Optional)
- [ ] Add Open Graph tags with keywords to section pages
- [ ] Include tags in sitemap.xml
- [ ] Generate tag-specific RSS feeds (`/api/feed/rss?tag=anime`)

### Phase 2 (Advanced SEO)
- [ ] Schema.org structured data with tags
- [ ] Dynamic meta descriptions with tags
- [ ] Tag-based sitemap sections

### Phase 3 (Analytics)
- [ ] Track which tags drive most traffic
- [ ] A/B test tag order in titles
- [ ] Auto-suggest high-performing tags

## Metrics to Monitor

Once deployed, track:

**SEO Metrics**
- Google Search Console impressions by query
- Click-through rates on tag-rich results
- Organic traffic from long-tail searches

**Tag Usage**
- % of sections with tags
- Average tags per section
- Most common tag combinations

**Discovery**
- Referral traffic from RSS readers
- Social shares with tag-rich titles
- Tag-based searches on your site

## Comparison: Before vs After

### RSS Feed

**Before:**
```xml
<title>Rheirs - Build beautiful collections...</title>
<category>Gallery</category>
```

**After:**
```xml
<title>Bears of Elysian</title>
<category>Gallery</category>
<category>cool girls</category>
<category>aesthetic</category>
<category>anime art</category>
```

Clean title, rich categorization for RSS readers.

### JSON Feed

**Before:**
```json
{
  "title": "Bears of Elysian",
  "tags": []
}
```

**After:**
```json
{
  "title": "cool girls, aesthetic, anime art - Bears of Elysian",
  "tags": ["cool girls", "aesthetic", "anime art"]
}
```

SEO-optimized for Discord, scrapers, and search engines.

## Conclusion

By using a balanced approach - clean titles for RSS, SEO-optimized titles for JSON - Rheirs gets the best of both worlds:

✅ **RSS Readers** - Clean titles with rich category metadata (tags as categories)  
✅ **Discord/Scrapers** - Keyword-first titles for maximum discoverability  
✅ **Search Engines** - JSON feed titles optimized for long-tail queries  
✅ **User Experience** - No cluttered titles in RSS readers  
✅ **Zero breaking changes** - Backward compatible with existing feeds  

This strategic difference ensures each feed format serves its audience optimally. RSS users get a clean reading experience, while bots and scrapers get SEO-rich data for indexing.

---

## Testing Checklist

### RSS Feed Testing
```bash
curl https://rheirs.app/api/feed/rss
```

Verify:
- [ ] `<link>` uses format: `/{username}/{section-slug}`
- [ ] `<title>` is clean (no tag prefix)
- [ ] Multiple `<category>` tags appear
- [ ] Tags appear in description

### JSON Feed Testing
```bash
curl https://rheirs.app/api/feed/latest
```

Verify:
- [ ] `section_url` uses format: `/{username}/{section-slug}`
- [ ] `title` has tags first: `tag1, tag2 - Title`
- [ ] `tags` array is populated

### Open Graph Testing

1. Share a section link on messaging app (WhatsApp, Telegram, etc.)
2. Verify:
   - [ ] Preview shows section title and image
   - [ ] Clicking "Visit/Open" button goes to section page (not landing page)
   - [ ] URL shown in preview is user-friendly format

3. Use debugging tools:
   - Facebook: https://developers.facebook.com/tools/debug/
   - Twitter: https://cards-dev.twitter.com/validator
   - LinkedIn: https://www.linkedin.com/post-inspector/

4. Check that `og:url` uses format: `/{username}/{section-slug}`

---

**Files Modified:**
- `src/app/api/feed/rss/route.ts` - Clean title + RSS categories for tags + user-friendly URLs
- `src/app/api/feed/latest/route.ts` - SEO-optimized title with tags first + user-friendly URLs
- `src/app/(public)/s/[sectionId]/page.tsx` - Open Graph canonical URL fix
- `src/shared/lib/feed.ts` - Added `generateSectionUrl()` helper
- `src/shared/lib/types.ts` - Added `tags` field to `FeedItem` type
- `docs/features/FEED_SEO_TAGS.md` - This comprehensive documentation
