# Quick Test Guide - Block Editor & Image Compression

## How to Test Locally

### 1. Start Development Server

**Use Git Bash** (not PowerShell - PATH issue):
```bash
cd "d:/Studio Projects/Rheirs"
npm run dev
```

### 2. Open Dashboard

Navigate to: `http://localhost:3000/dashboard`

---

## Test Scenarios

### ✅ Test 1: Image Compression (Profile)

1. Click "Edit" on profile
2. Scroll to "Profile Picture"
3. Click "Click or drag to upload"
4. Select a large photo (>2MB recommended)
5. **Expected**: 
   - See "Compressing image..." toast
   - See "Avatar uploaded successfully!" toast
   - Image appears in preview
   - Upload completes in seconds (not timeout)

**Repeat for Banner upload**

---

### ✅ Test 2: Create Text Block

1. Click "Add Section"
2. Name it "Test Section"
3. Click "Add Block" dropdown
4. Select "Text"
5. Type: `This is **bold** and this is a [link](https://google.com)`
6. Click "Save Section"
7. Visit your profile page
8. **Expected**: Text with bold formatting and clickable link

---

### ✅ Test 3: Create Image Block

1. In a section, click "Add Block" → "Image"
2. Click "Upload Image"
3. Select a large photo (>2MB)
4. **Expected**: 
   - "Compressing image..." toast
   - "Image uploaded successfully!" toast
   - Image URL appears in field
   - Preview shows below
5. Add caption: "My cool photo"
6. Click "Save Section"
7. Visit profile
8. **Expected**: Image displays with caption

---

### ✅ Test 4: Create Gallery Block

1. Click "Add Block" → "Gallery"
2. Set columns to 3
3. Set aspect ratio to "Square"
4. Click "Add Images"
5. Select 3-5 large photos
6. **Expected**:
   - "Compressing image..." toast for each
   - All images appear as thumbnails
   - Each has a caption field
7. Add captions to each image
8. Click "Save Section"
9. Visit profile
10. **Expected**: Images in 3-column grid, square aspect ratio

---

### ✅ Test 5: Create Carousel Block

1. Click "Add Block" → "Carousel"
2. Check "Show Dots"
3. Check "Auto Play"
4. Click "Add Images"
5. Select 3+ photos
6. **Expected**: Images list with remove buttons
7. Click "Save Section"
8. Visit profile
9. **Expected**: Working carousel with arrows, dots, auto-advance

---

### ✅ Test 6: Create Quote Block

1. Click "Add Block" → "Quote"
2. Quote: "This is an amazing platform!"
3. Author: "Happy User"
4. Click "Save Section"
5. Visit profile
6. **Expected**: Styled quote with attribution

---

### ✅ Test 7: Create Links Block

1. Click "Add Block" → "Links"
2. Click "Add Link" 3 times
3. Fill in:
   - Link 1: Title "GitHub", URL "https://github.com", Icon "💻"
   - Link 2: Title "LinkedIn", URL "https://linkedin.com", Icon "💼"
   - Link 3: Title "Email", URL "mailto:test@example.com", Icon "📧"
4. Click "Save Section"
5. Visit profile
6. **Expected**: Three styled link buttons with icons

---

### ✅ Test 8: Mixed Block Section

Create one section with ALL block types:
1. Text block
2. Image block (with upload)
3. Quote block
4. Divider block
5. Gallery block (3+ images)
6. Carousel block (3+ images)
7. Links block (2+ links)

**Expected**: All display correctly in order on profile page

---

### ✅ Test 9: Remove Blocks

1. Edit a section with multiple blocks
2. Click "Remove" on different block types
3. Click "Save Section"
4. Visit profile
5. **Expected**: Removed blocks no longer appear

---

### ✅ Test 10: Mobile View

1. Open Chrome DevTools (F12)
2. Click device toolbar (Ctrl+Shift+M)
3. Select "iPhone 12 Pro"
4. Navigate to your profile
5. **Expected**:
   - All blocks responsive
   - Gallery adjusts columns
   - Carousel works with touch
   - Text wraps properly
   - Links stack vertically

---

## Common Issues

### Issue: "Compressing image..." but never completes
**Fix**: Check browser console for errors. File might be corrupted.

### Issue: "JSON failed" still appears
**Fix**: 
1. Verify you're using the updated code
2. Check that `compressImage()` is being called
3. Look at Network tab - is file actually compressed?

### Issue: Images don't appear on profile
**Fix**:
1. Check Cloudinary is configured (`.env.local`)
2. Verify image URLs are valid
3. Check browser console for CORS errors

### Issue: Section won't save
**Fix**:
1. Check browser console for validation errors
2. Verify all required fields are filled
3. Try with fewer blocks first

### Issue: Dashboard doesn't load
**Fix**:
1. Check terminal for TypeScript errors
2. Verify you're logged in
3. Check database connection

---

## Verification Checklist

After testing, verify:

- [ ] No console errors on dashboard
- [ ] No console errors on profile page
- [ ] Images load on profile
- [ ] Links are clickable
- [ ] Carousel auto-advances (if enabled)
- [ ] Gallery respects column/aspect ratio settings
- [ ] Mobile view works correctly
- [ ] Page loads reasonably fast (<3s)
- [ ] Images are WebP format (check Network tab)
- [ ] Compressed images are smaller than originals

---

## Build Test

Before deploying, test the production build:

**In Git Bash:**
```bash
npm run build
```

**Expected**: No errors, build completes successfully

If you see TypeScript errors, fix them before pushing.

---

## Deployment Test

After pushing to Vercel:

1. Wait for deployment to complete
2. Visit production URL
3. Test all scenarios above on production
4. Verify Cloudinary images work
5. Check upload limits on production
6. Monitor for any errors

---

## Performance Check

Use Chrome DevTools → Lighthouse:

1. Navigate to profile page
2. Open DevTools (F12)
3. Click "Lighthouse" tab
4. Run audit for "Performance"
5. **Target**: >80 score

---

## Questions to Answer

After testing:

1. **Speed**: How fast are uploads now vs. before?
2. **Size**: What's the average file size reduction?
3. **UX**: Is the editor intuitive?
4. **Mobile**: Does everything work on phone?
5. **Errors**: Any edge cases that break?

---

## Next: Production Deployment

Once all tests pass:

```bash
# In Git Bash
git add .
git commit -m "Complete block editor with image compression"
git push origin main
```

Then monitor Vercel deployment!
