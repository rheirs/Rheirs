# Cloudinary Cascade Delete Implementation

## 🎯 Problem

Previously, when deleting sections in Rheirs, only the database record was removed. **Cloudinary assets remained on the server indefinitely**, creating:

1. **Legal liability**: CSAM/illegal content persists even after "deletion"
2. **Storage costs**: Orphaned files accumulate over time
3. **Cloudinary account risk**: Hosting violating content can lead to account suspension

## ✅ Solution

Implemented cascade deletion that **deletes Cloudinary assets BEFORE removing database records**.

## 🏗️ Architecture

### Flow
```
User/Admin deletes section
    ↓
Extract all Cloudinary URLs from blocks (gallery, images, audio, covers)
    ↓
Parse public_id from each URL
    ↓
Delete assets from Cloudinary in parallel (Promise.all)
    ↓
Log successes and failures
    ↓
Delete section from database (regardless of Cloudinary result)
    ↓
Return success with deletion summary
```

### Files Created/Modified

#### New Files
- **`src/shared/lib/section-assets.ts`** - Extract Cloudinary URLs from section blocks
- **`src/app/api/sections/[id]/route.ts`** - User delete endpoint with cascade
- **`docs/CLOUDINARY_CASCADE_DELETE.md`** - This documentation

#### Modified Files
- **`src/shared/lib/cloudinary.ts`** - Added deletion utilities:
  - `extractPublicId()` - Parse public_id from Cloudinary URL
  - `deleteCloudinaryAsset()` - Delete single asset
  - `deleteCloudinaryAssets()` - Delete multiple assets (best-effort)
- **`src/app/api/admin/sections/[id]/route.ts`** - Added cascade deletion
- **`src/features/sections/hooks/useSections.ts`** - Use API endpoint instead of direct Supabase

## 🔧 Implementation Details

### 1. URL Parsing
Since blocks only store URLs (not public_ids), we parse the public_id from URLs:

```typescript
// Input:  https://res.cloudinary.com/.../upload/v123/roomlet/user/gallery/photo.jpg
// Output: roomlet/user/gallery/photo
```

### 2. Best-Effort Strategy
We use **Promise.all** for parallel deletion but **never block DB deletion**:

- ✅ Delete all Cloudinary assets in parallel
- ✅ Log which assets succeeded/failed
- ✅ Always proceed with DB deletion (even if Cloudinary fails)
- ✅ Return summary to client

**Rationale**: If we rollback on Cloudinary failure, orphaned assets become permanent (e.g., assets already deleted manually, expired URLs, etc.)

### 3. Block Types Scanned
- **`image`**: Single image URL
- **`gallery`**: Array of image URLs
- **`carousel`**: Array of image URLs  
- **`audio`**: Audio file URL + cover art URL

### 4. Logging
All deletions are logged with:
- Section ID
- User ID / Admin ID
- Asset count
- Success/failure per asset
- Cloudinary error messages

Example log:
```
[DELETE /api/sections/abc123] Found 5 Cloudinary assets to delete
[DELETE /api/sections/abc123] Cloudinary deletion: 4/5 succeeded
[DELETE /api/sections/abc123] 1 assets failed to delete:
  - publicId: roomlet/user/old-image (error: not found)
[DELETE /api/sections/abc123] Section deleted successfully by user xyz789
```

## 🧪 Testing

### Manual Test Checklist
- [ ] Delete section with single image
- [ ] Delete section with gallery (multiple images)
- [ ] Delete section with carousel
- [ ] Delete section with audio + cover art
- [ ] Delete section with mixed block types
- [ ] Verify Cloudinary assets are deleted (check Cloudinary dashboard)
- [ ] Verify DB record is deleted
- [ ] Test admin deletion
- [ ] Test with invalid Cloudinary URLs (should not block deletion)
- [ ] Test with already-deleted assets (should log "not found" but succeed)

### Integration Test Scenarios
```typescript
// 1. Successful cascade deletion
POST /api/sections → Create section with gallery
DELETE /api/sections/:id → Verify:
  - Response includes cloudinaryDeletion: { succeeded: X, failed: 0 }
  - Assets removed from Cloudinary
  - Section removed from DB

// 2. Partial failure (some assets already deleted)
DELETE /api/sections/:id → Verify:
  - Response includes cloudinaryDeletion: { succeeded: X, failed: Y }
  - Section still removed from DB
  - Failed assets logged to console

// 3. Cloudinary misconfigured
DELETE /api/sections/:id → Verify:
  - Section still deleted from DB
  - Error logged but operation succeeds
```

## 🔒 Security Considerations

### Admin Delete
- ✅ Verifies `is_admin` flag before deletion
- ✅ Logs admin user ID for audit trail
- ✅ Same cascade deletion as user delete

### User Delete
- ✅ Verifies ownership (profile.user_id === authenticated user)
- ✅ Cannot delete other users' sections
- ✅ API route enforces auth with Supabase RLS

### Rate Limiting
Consider adding rate limiting to delete endpoints to prevent abuse:
- User: 10 deletes per minute
- Admin: 100 deletes per minute

## 📊 Monitoring

### Metrics to Track
1. **Deletion success rate**: `succeeded / total` per request
2. **Orphaned assets**: Assets that fail repeatedly (manual cleanup needed)
3. **Average asset count per section**: Helps estimate Cloudinary API usage

### Alerting
Set up alerts for:
- **High failure rate**: > 20% assets failing to delete
- **Cloudinary API errors**: Rate limiting, auth failures
- **Large deletions**: Admin deleting > 100 sections (potential abuse)

## 🚀 Future Enhancements

### 1. Async Cleanup Queue
For large galleries (>50 images), consider async processing:
- Delete DB record immediately (better UX)
- Queue Cloudinary deletion in background job
- Retry failed deletions with exponential backoff

### 2. Orphaned Asset Scanner
Periodic job to find and delete orphaned assets:
```sql
-- Find Cloudinary URLs in DB
SELECT blocks FROM sections WHERE blocks @> '[{"content":{"image":{"url":"res.cloudinary"}}}]'

-- Compare with Cloudinary asset list
-- Delete assets not referenced in DB
```

### 3. Soft Delete Option
For legal/recovery purposes:
- Add `deleted_at` column to sections
- Hide from UI but keep in DB for 30 days
- Allow admin to restore within window
- Permanently delete after 30 days (with cascade)

## 🔗 Related Documentation

- **Cloudinary API**: https://cloudinary.com/documentation/admin_api#delete_resources
- **Content Moderation**: `docs/CONTENT_MODERATION.md`
- **Admin System**: `docs/ADMIN_SYSTEM.md`
- **Block System**: `docs/blocks/system-architecture.md`

## 📝 Changelog

### 2024-01-XX - Initial Implementation
- Added `extractPublicId()` and `deleteCloudinaryAssets()` to cloudinary.ts
- Created `section-assets.ts` for URL extraction
- Updated user and admin delete endpoints
- Updated `useSections` hook to use API endpoint
- Best-effort deletion strategy with comprehensive logging

---

**Next Steps**: Report/Moderation System + Username Protection (see SECURITY_CHECKLIST.md)
