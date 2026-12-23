# OpenGraph Image Generation Debug

## Issue
Recent sections (uploaded after R2/upload-worker changes) show "Image is invalid - Offset is outside the bounds of the DataView" error when validating OpenGraph images. Older sections work fine.

## Root Cause Analysis

### Image Storage Format
- **New format** (current): Gallery images stored as objects `{ url: "...", caption: "" }`
- **Old format** (legacy): Gallery images may have been stored as direct strings
- Both OpenGraph routes now handle both formats correctly

### Image Storage Flow
1. User uploads images → Upload worker queues them
2. Upload worker compresses and uploads to API at `/api/upload/gallery`
3. API endpoint uploads to R2 storage via `uploadFile()` from `storage.ts`
4. R2 storage returns URL: `https://bucket.account-id.r2.dev/path/to/file.jpg` (or custom domain)
5. `useUploadQueueObserver` adds image to block as `{ url, caption: '' }`

## Changes Made

### 1. Enhanced Image Extraction (`getPreviewImage()`)
Both OpenGraph routes now handle:
- Object format: `{ url: "...", caption: "..." }`
- Direct string format: `"https://..."`
- Audio blocks: Changed from `coverArt` to `audioCoverUrl`

### 2. Image Accessibility Verification
Before using an image, both routes now:
1. Perform HEAD request to verify image is accessible
2. Log HTTP status and content-type
3. Fall back gracefully if image can't be fetched

### 3. Enhanced Logging
Added debug logs for:
- Raw gallery block structure (first 2 images)
- Image HEAD check status
- Content-type header
- Which fallback is being used (preview image, banner, or generated card)

### 4. Code Structure
- Extracted fallback logic into helper functions
- Better error handling with try-catch
- Graceful degradation: preview image → banner → generated card

## Files Modified
- `src/app/(public)/[username]/[section]/opengraph-image/route.tsx` (unpublished sections)
- `src/app/(public)/s/[sectionId]/opengraph-image/route.tsx` (published sections)

## Next Steps to Debug

### 1. Check Vercel Function Logs
Look for recent section requests in Vercel logs to see:
```
[Section OG] Preview image: https://...
[Section OG] Gallery block images: [{"url":"...","caption":""},...]
[Section OG] Image HEAD check: 200 image/jpeg
[Section OG] Using preview image: https://...
```

Or if failing:
```
[Section OG] Image HEAD check: 403 ...
[Section OG] Image fetch failed: ...
[Section OG] Using banner fallback
```

### 2. Test Image URLs Directly
Copy an R2 image URL from logs and test:
```bash
curl -I https://bucket.account-id.r2.dev/roomlet/.../image.jpg
```

Expected: `HTTP/2 200` with `content-type: image/jpeg`
If 403/404: R2 bucket public access not configured

### 3. Check R2 Bucket Configuration
In Cloudflare dashboard:
- R2 bucket settings → Public Access
- Should be "Allowed" for public access
- Or configure custom domain with public access

### 4. Test OpenGraph Validators
Use these tools to test section URLs:
- https://www.opengraph.xyz/
- https://developers.facebook.com/tools/debug/
- https://cards-dev.twitter.com/validator

Check if they can fetch the image or if they show specific errors.

## Possible Causes

### Scenario 1: R2 Images Not Publicly Accessible
**Symptoms**: HEAD request returns 403
**Solution**: Enable public access on R2 bucket or configure CORS

### Scenario 2: CORS Issues
**Symptoms**: Browser can't fetch image from different origin
**Solution**: Add CORS headers to R2 bucket

### Scenario 3: Image Format Issues
**Symptoms**: Image URL is malformed or points to wrong location
**Solution**: Already handled - code now accepts both formats

### Scenario 4: Next.js ImageResponse Limitations
**Symptoms**: ImageResponse can't fetch external images in edge runtime
**Solution**: May need to proxy images through API route or use data URLs

## Testing Commands

After deployment, test with:
```bash
# Check unpublished section OG image
curl -I "https://rheirs.app/enufthy/my-gallery/opengraph-image"

# Check published section OG image  
curl -I "https://rheirs.app/s/SECTION_UUID/opengraph-image"
```

## Expected Behavior
- Old sections: Work fine (likely have Cloudinary URLs or older format)
- New sections: Should now work with improved error handling and logging
- If images still fail: Will gracefully fall back to banner or generated card

## Status
✅ Code improvements deployed
⏳ Waiting for Vercel logs to confirm root cause
🔍 Need to verify R2 public access configuration
