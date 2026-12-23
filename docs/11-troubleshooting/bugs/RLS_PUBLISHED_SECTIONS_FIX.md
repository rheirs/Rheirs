# RLS Policy Fix: Published Sections Visibility

## Problem

Users couldn't publish sections to gallery while hiding them from their profile. When they unchecked "Visible on profile", the published section also disappeared from the gallery.

### Root Cause

The RLS (Row Level Security) policy on the `sections` table was too restrictive:

```sql
-- OLD POLICY (BROKEN)
CREATE POLICY "sections_select" ON sections FOR SELECT
  USING (
    visible = true 
    OR auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id)
  );
```

This policy blocked ALL queries for sections where `visible = false`, even though:
- The section had `published = true`
- Gallery queries only checked `published` field
- The intent was to show published sections in gallery

### Why It Failed

Even though application code correctly queried:
```tsx
.eq('published', true)  // ✅ Correct query
```

Supabase's RLS layer blocked rows where `visible = false` **before** the query could see them.

## Solution

Updated the RLS policy to respect both `published` AND `visible` fields:

```sql
-- NEW POLICY (FIXED)
CREATE POLICY "sections_select" ON sections FOR SELECT
  USING (
    published = true          -- Allow published sections (gallery)
    OR visible = true         -- Allow visible sections (profiles)
    OR auth.uid() = (...)    -- Allow owners to see their own
  );
```

### Logic Flow

| published | visible | Gallery | Profile | Direct Link |
|-----------|---------|---------|---------|-------------|
| true      | true    | ✅ Yes  | ✅ Yes  | ✅ Yes      |
| true      | false   | ✅ Yes  | ❌ No   | ✅ Yes      |
| false     | true    | ❌ No   | ✅ Yes  | ✅ Yes      |
| false     | false   | ❌ No   | ❌ No   | ✅ Yes*     |

*Direct link only accessible if you know the URL

## How to Apply

Run the migration in your Supabase SQL Editor:

```bash
# File location
db/migrations/014_fix_rls_published_sections.sql
```

### Steps:
1. Go to Supabase Dashboard → SQL Editor
2. Copy contents of `014_fix_rls_published_sections.sql`
3. Paste and run
4. Verify with test query:

```sql
-- Should return published sections regardless of visible field
SELECT id, title, published, visible
FROM sections
WHERE published = true
LIMIT 5;
```

## Use Cases Now Supported

### Use Case 1: Gallery Only (NEW ✨)
User wants section discoverable but not on their main profile:
```
published = true
visible = false
```
**Result:** Shows in `/gallery`, `/discover-list` but NOT in `/{username}`

### Use Case 2: Profile Only
User wants section on profile but not public discovery:
```
published = false
visible = true
```
**Result:** Shows in `/{username}` but NOT in `/gallery`

### Use Case 3: Everywhere
Maximum visibility:
```
published = true
visible = true
```
**Result:** Shows everywhere

### Use Case 4: Private/Draft
Only accessible via direct link:
```
published = false
visible = false
```
**Result:** Only via `/s/{sectionId}` if you know the URL

## Technical Details

### RLS Evaluation Order
1. **User makes query**: `SELECT * FROM sections WHERE published = true`
2. **RLS checks first**: Is this row allowed per policy?
   - Old: ❌ Blocks if `visible = false`
   - New: ✅ Allows if `published = true` OR `visible = true`
3. **Query filters second**: Apply WHERE clause
4. **Return results**: Only rows passing both checks

### Performance Impact
- Minimal: RLS policies are evaluated at database level
- Indexes still work: Existing indexes on `published` and `visible` remain effective
- No additional queries: Same execution plan

## Files Modified

### Database
- `db/migrations/014_fix_rls_published_sections.sql` - New migration

### No Code Changes Required
The application code was already correct:
- ✅ Gallery pages query `published = true`
- ✅ Profile pages query `visible = true`
- ✅ Dashboard queries own sections

The bug was purely in the database RLS policy.

## Testing

### Before Fix
```
Section: published=true, visible=false
Gallery query: .eq('published', true)
Result: ❌ Empty (blocked by RLS)
```

### After Fix
```
Section: published=true, visible=false
Gallery query: .eq('published', true)
Result: ✅ Section returned
```

### Test Scenarios

1. **Create published section with visible=false**
   - Should appear in gallery
   - Should NOT appear in profile
   
2. **Create unpublished section with visible=true**
   - Should appear in profile
   - Should NOT appear in gallery

3. **Toggle visible on published section**
   - Should remain in gallery
   - Should toggle on/off in profile

4. **Unpublish section**
   - Should disappear from gallery
   - Should respect visible setting on profile

## Migration Safety

- ✅ **Non-destructive**: Only updates policy, no data changes
- ✅ **Reversible**: Can revert by recreating old policy
- ✅ **Zero downtime**: Policy update is instant
- ✅ **Backward compatible**: Existing queries continue to work

## Rollback

If needed, revert to old policy:

```sql
DROP POLICY IF EXISTS "sections_select" ON sections;

CREATE POLICY "sections_select" ON sections FOR SELECT
  USING (
    visible = true 
    OR auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id)
  );
```

## Related Documentation

- [Supabase RLS Documentation](https://supabase.com/docs/guides/auth/row-level-security)
- [Rheirs Section Types](../blocks/implementation-summary.md)
- [Gallery Discovery System](../features/DISCOVERY_SYSTEM.md)

## Result

Users can now independently control:
1. **Gallery visibility** via Publish/Unpublish
2. **Profile visibility** via Visible checkbox

This provides maximum flexibility for content management! 🎯
