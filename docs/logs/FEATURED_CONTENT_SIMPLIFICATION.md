# Featured Content Simplification

**Date**: Current Session
**Author**: Kiro AI (based on user feedback)
**Issue**: Over-engineered featured rotation system with unnecessary complexity

## Problem Identified

The original `dynamic-featured-rotation` feature was over-scoped with three parallel rotation strategies:
1. **Time-based** - Auto-expiry after N hours
2. **Manual curation** - Admin picks featured content
3. **Hybrid algorithmic scoring** - View count + recency + engagement metrics

### Why This Was Wrong

The stated problem: *"High-view content stays featured forever, gets stale"*

The minimal fix needed: Either manual curation OR time-based expiry would solve this alone.

We built:
- Three interchangeable strategies with mode-switching infrastructure
- Hybrid scoring with normalized metrics (view count, recency, engagement)
- Engagement tracking table (unique visitors, time on page)
- Configuration table to switch between modes
- Complex orchestrator to delegate to strategies

### The Core Insight

**"Featured" is an editorial decision**, not an algorithmic one. When you feature something, you're saying "we, as the platform, vouch for this." That's a curatorial/quality judgment about:
- Is it well-made and on-brand?
- Does it represent what we want Rheirs to look like?
- Is there good diversity in style/category?

None of that can be measured by view count, recency, or engagement rate:
- High views could mean controversial/clickbaity content
- High engagement could be a small niche obsessing over something unremarkable
- An algorithm has no concept of "we need variety" or brand fit

## The Simplified Solution

**Manual curation with optional expiry as a safety net.**

### What We Kept

1. **featured_sections table** (simplified)
   - `section_id` - What's featured
   - `priority` - Display order (drag-and-drop in admin UI)
   - `featured_at` - When it was featured
   - `featured_until` - Optional expiry (NULL = never expires)
   - `featured_by` - Which admin featured it

2. **FeaturedContentService** (single strategy)
   - `getFeaturedSections()` - Returns manually curated list, auto-filters expired
   - `addToFeatured(sectionId, userId, priority?, expiryHours?)` - Admin adds with optional expiry
   - `removeFromFeatured(sectionId)` - Admin removes
   - `reorderFeatured(sectionIds[])` - Admin drag-and-drop reordering

3. **Admin authorization** - Ensure only admins can curate

4. **Cache layer** - 60s TTL to match ISR

### What We Removed

1. ❌ **Hybrid scoring strategy** - Entire scoring-utils.ts file
2. ❌ **Time-based rotation strategy** - Folded expiry into manual curation
3. ❌ **section_engagement table** - No engagement tracking needed
4. ❌ **rotation_config table** - No mode switching needed
5. ❌ **featured_score column** - No computed scores needed
6. ❌ **featured_mode column** - Single strategy only
7. ❌ **manual_boost_multiplier column** - No scoring = no boosts
8. ❌ **Rotation mode enum and discriminated unions** - Simplified types
9. ❌ **Strategy pattern orchestrator** - Single service, not multiple strategies

## Database Schema (Final)

```sql
-- Minimal, correct schema
CREATE TABLE featured_sections (
  id UUID PRIMARY KEY,
  section_id UUID NOT NULL UNIQUE,  -- One section can be featured once
  priority INTEGER NOT NULL,         -- Display order (lower = higher)
  featured_at TIMESTAMPTZ NOT NULL,  -- When admin featured it
  featured_until TIMESTAMPTZ,        -- Optional expiry (NULL = never)
  featured_by UUID NOT NULL,         -- Which admin did it
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  
  FOREIGN KEY (section_id) REFERENCES sections(id),
  FOREIGN KEY (featured_by) REFERENCES profiles(id)
);
```

### Query Example

```sql
-- Gallery page query (simple!)
SELECT fs.*, s.*, p.*, c.*
FROM featured_sections fs
JOIN sections s ON fs.section_id = s.id
JOIN profiles p ON s.profile_id = p.id
JOIN categories c ON s.category_id = c.id
WHERE s.published = true
  AND (fs.featured_until IS NULL OR fs.featured_until >= NOW())
ORDER BY fs.priority ASC
LIMIT 10;
```

## Implementation Progress

### Files Created (Kept)
- ✅ `featured-content-service.ts` - Single service, all methods
- ✅ `admin-auth.ts` - Authorization middleware
- ✅ `cache-service.ts` - Reusable cache abstraction
- ✅ `featured-rotation-schemas.ts` - Simplified Zod validation
- ✅ `020_featured_sections.sql` - Core table (simplified via 023)
- ✅ `023_simplify_featured_content.sql` - Cleanup migration

### Files Deleted (Removed Complexity)
- ❌ `scoring-utils.ts` - Hybrid scoring not needed
- ❌ `time-based-rotation.ts` - Folded into main service
- ❌ `manual-curation.ts` - Renamed to featured-content-service.ts

### Migrations Status
- Migration 020 series: Already created (complex version)
- Migration 023: New cleanup migration to simplify existing tables
- Can safely apply 023 to fix if you already applied 020 series

## Lessons Learned

### Red Flags We Missed Initially

1. **"Multiple rotation strategies" as a design goal** - This itself was the over-scoping
2. **Premature configurability** - Building mode-switching for "what if we change our minds later"
3. **Algorithm for editorial decisions** - Scoring doesn't solve curation problems
4. **Fraction of plan needed** - ~80% of the original 56 tasks weren't needed

### The Right Approach

1. **Solve the stated problem** - Stale content → manual curation + expiry
2. **Match the domain** - Featured = editorial → human judgment required
3. **Minimal viable** - Single strategy that works, not three parallel ones
4. **Add later if needed** - But question whether "trending" should be separate from "featured"

## Impact

- **Before**: 56 tasks, 3 strategies, 15 sections in design doc
- **After**: ~12 tasks, 1 strategy, 3 sections in design doc
- **Complexity reduction**: ~80%
- **Functionality preserved**: 100% (for the actual problem)

## Next Steps

1. Apply migration 023 to simplify existing schema
2. Complete API routes (add, remove, reorder)
3. Build minimal admin UI (list, drag-and-drop, add/remove buttons, optional expiry field)
4. Integrate with gallery page
5. Ship it

That's it. No hybrid scoring. No engagement tracking. No mode switching. Just curated featured content with an expiry safety net.

---

**Conclusion**: Sometimes the best code is the code you don't write. The problem was staleness, not ranking quality. Manual curation solves staleness. Done.

