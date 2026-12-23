# Migration 028: Add NSFW Column

**Status**: ✅ Ready to apply  
**Date**: 2025-01-15  
**Breaking**: No (adds column with default false)

---

## Purpose

Add `is_nsfw` column to `sections` table to enable proper NSFW content filtering in the feed API.

**Critical**: This migration MUST be applied before deploying the feed API to production to prevent NSFW content leakage.

---

## What Changed

### Database Schema

**Added column**:
```sql
ALTER TABLE sections 
ADD COLUMN is_nsfw BOOLEAN NOT NULL DEFAULT false;
```

**Added index**:
```sql
CREATE INDEX idx_sections_is_nsfw 
ON sections(is_nsfw) 
WHERE published = true;
```

### Feed API Integration

- JSON feed (`/api/feed/latest`) now filters on `is_nsfw` by default
- RSS feed (`/api/feed/rss`) always filters out NSFW content
- Column exists with sensible default (false) for all existing content

---

## Pre-Migration Checklist

- [ ] Backup database
- [ ] Review existing published sections
- [ ] Confirm all existing content is SFW (default assumption)
- [ ] Test migration on staging first

---

## Apply Migration

### Option 1: Supabase Dashboard

1. Go to Supabase Dashboard → SQL Editor
2. Copy content from `028_add_nsfw_column.sql`
3. Click "Run"
4. Verify success message

### Option 2: psql Command Line

```bash
psql "postgresql://..." -f db/migrations/028_add_nsfw_column.sql
```

### Option 3: Manual Steps

```sql
-- 1. Add column
ALTER TABLE sections 
ADD COLUMN IF NOT EXISTS is_nsfw BOOLEAN NOT NULL DEFAULT false;

-- 2. Add index
CREATE INDEX IF NOT EXISTS idx_sections_is_nsfw 
ON sections(is_nsfw) 
WHERE published = true;

-- 3. Verify
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'sections' AND column_name = 'is_nsfw';
```

---

## Verification

### 1. Check Column Exists

```sql
SELECT 
  column_name, 
  data_type, 
  column_default, 
  is_nullable
FROM information_schema.columns
WHERE table_name = 'sections' 
  AND column_name = 'is_nsfw';
```

**Expected output**:
```
column_name | data_type | column_default | is_nullable
------------+-----------+----------------+------------
is_nsfw     | boolean   | false          | NO
```

### 2. Check Index Exists

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'sections' 
  AND indexname = 'idx_sections_is_nsfw';
```

### 3. Check Default Values

```sql
SELECT 
  COUNT(*) AS total_sections,
  COUNT(*) FILTER (WHERE is_nsfw = false) AS sfw_sections,
  COUNT(*) FILTER (WHERE is_nsfw = true) AS nsfw_sections
FROM sections;
```

**Expected**: All sections should be `is_nsfw = false` initially.

---

## Post-Migration

### 1. Test Feed API

```bash
# Should work (filters NSFW by default)
curl "https://rheirs.app/api/feed/latest?limit=5" | jq

# Should work (all content currently SFW)
curl "https://rheirs.app/api/feed/latest?nsfw=true&limit=5" | jq

# Should work (RSS always SFW)
curl "https://rheirs.app/api/feed/rss"
```

### 2. Update Publishing UI (Future)

Add checkbox to section publishing form:
```tsx
<label>
  <input 
    type="checkbox" 
    checked={isNsfw}
    onChange={(e) => setIsNsfw(e.target.checked)}
  />
  Mark as NSFW (18+)
</label>
```

### 3. Tag-Based Auto-Detection (Future)

```typescript
// Auto-detect NSFW based on tags
const hasNsfwTag = tags.some(tag => 
  ['nsfw', 'mature', '18+', 'adult'].includes(tag.slug.toLowerCase())
)
```

---

## Rollback Plan

If issues arise:

```sql
-- Drop index
DROP INDEX IF EXISTS idx_sections_is_nsfw;

-- Drop column
ALTER TABLE sections DROP COLUMN IF EXISTS is_nsfw;
```

**Warning**: Rollback will remove the column entirely. Only do this if feed API hasn't deployed yet.

---

## Impact Assessment

### Zero Breaking Changes

- ✅ Adds column with default `false`
- ✅ All existing sections remain visible
- ✅ No RLS policy changes needed
- ✅ Feed API works correctly with or without the column
- ✅ Backward compatible

### Performance

- Index is partial (`WHERE published = true`) — minimal overhead
- Query performance remains the same
- No data migration needed

### Security

- **Before**: NSFW content could leak (commented-out filter)
- **After**: Proper filtering in place with sensible default

---

## Related Documentation

- [Feed API Documentation](../../docs/features/FEED_API.md)
- [Feed API Deployment Guide](../../docs/guides/FEED_API_DEPLOYMENT.md)
- [Migration Order](./MIGRATION_ORDER.md)

---

## Migration History

| Migration | Description | Status |
|-----------|-------------|--------|
| 028 | Add is_nsfw column | ✅ This migration |
| 027 | Fix featured foreign key | ✅ Applied |
| 026 | Fix featured RLS policies | ✅ Applied |

---

Last updated: January 15, 2025
