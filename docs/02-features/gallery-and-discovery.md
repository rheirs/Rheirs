# Gallery & Discovery System

## Overview
The gallery is Rheirs's main content discovery page, featuring categorized sections with badges, sorting, and collapsible categories for an optimized browsing experience.

---

## Features

### Gallery Organization
- ✅ Category-based sections (Art, Photography, Gaming, Design, Music, Writing)
- ✅ Collapsible category headers
- ✅ Sort by: Newest, Most Viewed, Most Bookmarked
- ✅ NEW and UPDATED badges on sections
- ✅ Responsive grid layout (1-4 columns)
- ✅ ISR caching (30s revalidation)

### Discovery Page
- ✅ Tag-based exploration (`/discover/{tag}`)
- ✅ Tag suggestions and autocomplete
- ✅ Popular tags display
- ✅ Search functionality
- ✅ NSFW filtering

---

## Gallery Page Features

### Category System
Each category displays sections published under that category:
- Art & Illustrations
- Photography & Visual
- Gaming & Projects
- Design & UI/UX
- Music & Audio
- Writing & Stories

### Section Badges

**NEW Badge** (Green Star ⭐)
- Shown on sections published within 7 days
- Helps users discover fresh content

**UPDATED Badge** (Blue Sparkles ✨)
- Shown on sections updated within 7 days
- Must be > 1 hour after initial publishing
- Not shown if section already has NEW badge

### Sorting Options
- **Newest** - Most recently published
- **Most Viewed** - Highest view count
- **Most Bookmarked** - Most user bookmarks

### Collapsible Categories
- Click category header to expand/collapse
- State persists in session
- Smooth animations
- Shows section count in header

---

## Performance Optimizations

### ISR (Incremental Static Regeneration)
```typescript
export const revalidate = 30 // 30 seconds
```

- Page cached for 30 seconds
- Reduces database load
- Near-instant page loads
- Background revalidation

### Query Optimization
**Before**: Sequential queries (9 queries in a loop)
```typescript
for (const category of categories) {
  const sections = await fetchSections(category) // Sequential
}
```

**After**: Parallel queries with Promise.all
```typescript
const sectionPromises = categories.map(cat => fetchSections(cat))
const sections = await Promise.all(sectionPromises) // Parallel
```

**Result**: ~9x faster gallery loading

### Revalidation Paths
Sections trigger gallery revalidation when:
- Published (`/api/sections/publish`)
- Unpublished (`/api/sections/[id]` DELETE)
- Deleted (`/api/sections/[id]` DELETE)

```typescript
revalidatePath('/gallery')
revalidatePath(`/${username}`)
```

---

## Discovery System

### Tag-Based Discovery
Users can explore content by tags:
```
/discover/cyberpunk
/discover/portrait-photography
/discover/game-dev
```

### Tag Suggestions
Smart tag autocomplete:
- Suggests relevant tags as users type
- Based on popular tags
- Category-specific suggestions
- Prevents duplicate tags

### Popular Tags API
```typescript
GET /api/tags/popular?limit=20
Response: [
  { tag: "digital-art", count: 45 },
  { tag: "portrait", count: 32 },
  // ...
]
```

---

## Database Schema

### Categories Table
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  slug VARCHAR(50) UNIQUE NOT NULL,
  icon VARCHAR(50),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Sections Table (Relevant Fields)
```sql
CREATE TABLE sections (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(user_id),
  title VARCHAR(200) NOT NULL,
  category_id UUID REFERENCES categories(id),
  published BOOLEAN DEFAULT false,
  approval_status VARCHAR(20) DEFAULT 'pending',
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Tags Table
```sql
CREATE TABLE tags (
  id UUID PRIMARY KEY,
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  tag VARCHAR(50) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_tags_section_id ON tags(section_id);
CREATE INDEX idx_tags_tag ON tags(tag);
```

---

## Gallery Query Logic

### Approved Sections Only
```typescript
.eq('published', true)
.eq('approval_status', 'approved')
.order('published_at', { ascending: false })
```

Only sections that are:
1. Marked as published
2. Approved by admin
3. Have valid category

### Per-Category Queries
```typescript
const { data } = await supabase
  .from('sections')
  .select(`
    *,
    profiles!sections_user_id_fkey (username, display_name, avatar_url),
    categories!sections_category_id_fkey (name, slug, icon)
  `)
  .eq('category_id', category.id)
  .eq('published', true)
  .eq('approval_status', 'approved')
  .not('category_id', 'is', null)
  .order('published_at', { ascending: false })
  .limit(20)
```

---

## Badge Logic Implementation

### NEW Badge (Green)
```typescript
const isNew = (publishedAt: string) => {
  const published = new Date(publishedAt)
  const now = new Date()
  const daysSince = (now.getTime() - published.getTime()) / (1000 * 60 * 60 * 24)
  return daysSince <= 7
}
```

### UPDATED Badge (Blue)
```typescript
const isUpdated = (publishedAt: string, updatedAt: string) => {
  const published = new Date(publishedAt)
  const updated = new Date(updatedAt)
  const now = new Date()
  
  // Must be updated more than 1 hour after publishing
  const hoursSincePublished = (updated.getTime() - published.getTime()) / (1000 * 60 * 60)
  if (hoursSincePublished <= 1) return false
  
  // Must be updated within last 7 days
  const daysSinceUpdate = (now.getTime() - updated.getTime()) / (1000 * 60 * 60 * 24)
  if (daysSinceUpdate > 7) return false
  
  // Don't show if already showing NEW
  const daysSincePublished = (now.getTime() - published.getTime()) / (1000 * 60 * 60 * 24)
  if (daysSincePublished <= 7) return false
  
  return true
}
```

---

## Component Structure

### Gallery Page
```
GalleryPageClient
├── Search/Filter Controls
├── Sort Dropdown
└── Categories
    └── CategorySection (collapsible)
        └── SectionCard[]
            ├── Thumbnail
            ├── Title
            ├── Creator Info
            ├── Category Badge
            ├── NEW/UPDATED Badge
            └── Bookmark Button
```

### Discovery Page
```
DiscoveryPage
├── Tag Header
├── Sort Controls
└── SectionGrid
    └── SectionCard[]
```

---

## Sorting Implementation

### Client-Side Sorting
```typescript
const sortSections = (sections: Section[], sortBy: SortOption) => {
  switch (sortBy) {
    case 'newest':
      return [...sections].sort((a, b) => 
        new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      )
    case 'most-viewed':
      return [...sections].sort((a, b) => b.view_count - a.view_count)
    case 'most-bookmarked':
      return [...sections].sort((a, b) => b.bookmark_count - a.bookmark_count)
  }
}
```

---

## Future Enhancements

### Planned
- [ ] Infinite scroll pagination
- [ ] Advanced filters (date range, view count)
- [ ] Save filter preferences
- [ ] "For You" personalized recommendations
- [ ] Multi-tag filtering
- [ ] Tag following

### Under Consideration
- [ ] Featured carousel at top
- [ ] Creator spotlights
- [ ] Trending sections algorithm
- [ ] Category icons customization
- [ ] A/B testing for layouts

---

## Troubleshooting

### Sections Not Appearing
1. Check `published = true`
2. Check `approval_status = 'approved'`
3. Verify `category_id` is not null
4. Check `published_at` timestamp

### Badges Not Showing
1. Verify `updated_at` field exists in query
2. Check date calculations
3. Ensure `published_at` is valid

### Slow Gallery Load
1. Check ISR cache is working
2. Verify parallel queries
3. Monitor Supabase performance
4. Check image CDN response times

---

## Related Documentation
- [Feed API](./feed-api.md) - External content consumption
- [Bookmarks](./bookmarks.md) - User bookmarking system
- [Tags & Discovery](./tags-and-discovery.md) - Tag system details

---

**Status**: ✅ Production-Ready  
**Last Updated**: August 2026  
**Performance**: ~9x faster than original implementation
