# Testing Guide - New Features

## 🎯 Quick Test Checklist

### 1. Floating Audio Player
**File to test**: Any profile with audio block

**Steps**:
1. ✅ Go to dashboard, add an audio block
2. ✅ Upload MP3 file (test with 5-10MB file)
3. ✅ Upload cover art image
4. ✅ Add title and artist
5. ✅ Save section
6. ✅ Click play - audio should start
7. ✅ Floating player appears bottom-right
8. ✅ Collapse the section - audio continues
9. ✅ Expand another section - player stays visible
10. ✅ Click pause on mini player - audio pauses
11. ✅ Click X on mini player - player disappears
12. ✅ Try adding second audio block - should see "Limit: 1" disabled state

**Expected**:
- Audio persists across sections
- Mini player shows cover, title, artist, time
- Only 1 audio block allowed per user
- Close button clears player completely

---

### 2. Unsaved Changes Protection
**File to test**: Dashboard editor

**Steps**:
1. ✅ Open any section editor
2. ✅ Make a change (add text, upload image, etc.)
3. ✅ Don't click save yet
4. ✅ Section should have yellow border + "⚠ unsaved" badge
5. ✅ Save button should be yellow "Save Changes"
6. ✅ Sticky banner appears at top: "You have X unsaved sections"
7. ✅ Click "Save All" - all sections save
8. ✅ Try to refresh page - browser warns you
9. ✅ Make change, try to navigate away - warning shows
10. ✅ Save the change - yellow indicators disappear

**Expected**:
- Visual indicators for unsaved state
- Browser prevents accidental navigation
- Save All button works for multiple sections
- Clean state after saving

---

### 3. Enhanced Preview Cards
**File to test**: Profile page OpenGraph

**Steps**:
1. ✅ Create a profile with content:
   - Add banner image
   - Add avatar
   - Add bio
   - Create 2-3 sections with different block types
   - Add text blocks with content
   - Add image/gallery blocks
   - Add audio block (optional)
   - Add links block (optional)

2. ✅ Visit your profile: `rheirs.app/yourusername`

3. ✅ Test preview card by sharing URL on:
   - **Discord**: Paste URL in any channel
   - **Twitter**: Compose tweet with URL
   - **LinkedIn**: Create post with URL
   - **Facebook**: Share link on timeline
   - **iMessage**: Send URL to friend

4. ✅ Or use validators:
   - https://www.opengraph.xyz/ - Paste your profile URL
   - https://cards-dev.twitter.com/validator - Check Twitter card
   - https://developers.facebook.com/tools/debug/ - Check Facebook

**Expected**:
- Card shows your banner as full background
- Avatar visible (140px, left side)
- Name and bio visible
- Block type badges show (🎵 Music, 🖼️ Gallery, 🔗 Links)
- Right side shows 2 content preview cards
- Preview cards show actual section titles and content
- Rheirs branding at bottom
- URL shows at bottom-right

---

### 4. SEO Metadata
**File to test**: Page source

**Steps**:
1. ✅ Visit profile: `rheirs.app/yourusername`
2. ✅ Right-click → View Page Source
3. ✅ Check for these meta tags:
   ```html
   <meta name="keywords" content="..." />
   <meta name="author" content="..." />
   <meta name="robots" content="..." />
   <link rel="canonical" href="..." />
   <script type="application/ld+json">...</script>
   ```

4. ✅ Test sitemap: `rheirs.app/sitemap.xml`
   - Should list all profiles
   - Should have timestamps
   - Should have priorities

5. ✅ Test robots.txt: `rheirs.app/robots.txt`
   - Should allow crawling
   - Should disallow /api/ and /dashboard

6. ✅ Use validators:
   - https://search.google.com/test/rich-results - Paste profile URL
   - Should detect ProfilePage schema

**Expected**:
- Meta tags present and accurate
- JSON-LD structured data valid
- Sitemap includes your profile
- Robots.txt configured correctly

---

### 5. PWA Manifest
**File to test**: Manifest and mobile behavior

**Steps**:
1. ✅ Visit site on mobile browser
2. ✅ Check for "Add to Home Screen" prompt
3. ✅ Test: `rheirs.app/manifest.json`
   - Should return JSON manifest
4. ✅ View page source, check for:
   ```html
   <link rel="manifest" href="/manifest.json" />
   <meta name="theme-color" content="#0a0a0a" />
   ```

**Expected**:
- Manifest accessible
- Theme color applied (dark)
- Installable as app on mobile

---

## 🐛 Known Issues to Watch For

### Audio Player
- ❓ Does audio stop when closing browser tab? (expected)
- ❓ Can you play audio from different sections? (should switch)
- ❓ Does X button fully clear the player? (should disappear)

### Unsaved Changes
- ❓ Does warning show when no actual changes? (should not)
- ❓ Does Save All work with 5+ sections? (should handle)
- ❓ Can you still navigate after saving? (should allow)

### Preview Cards
- ❓ Does card show when no banner? (should use gradient)
- ❓ Does card show when no content? (should show name/bio only)
- ❓ Do emojis render in badges? (platform dependent)
- ❓ Do images load in preview? (check Cloudinary URLs)

### SEO
- ❓ Does sitemap include new profiles? (should auto-update)
- ❓ Do search engines see JSON-LD? (use Google validator)
- ❓ Are keywords relevant? (check generated keywords)

---

## 📊 Performance Testing

### OpenGraph Image Generation
```bash
# Time the image generation
curl -w "@curl-format.txt" -o /dev/null -s \
  "rheirs.app/yourusername/opengraph-image"
```

**Expected**: < 2 seconds (edge runtime)

### Sitemap Generation
```bash
# Check sitemap load time
curl -w "@curl-format.txt" -o /dev/null -s \
  "rheirs.app/sitemap.xml"
```

**Expected**: < 1 second (cached after first load)

---

## 🎨 Visual Testing

### Browser DevTools
1. Open profile page
2. F12 → Network tab
3. Filter: Images
4. Find `opengraph-image`
5. Preview the image
6. Should see your enhanced card

### Social Media Debuggers
Clear cache and retest:
- **Facebook**: Click "Scrape Again" button
- **Twitter**: Cards cache for ~7 days
- **LinkedIn**: Usually updates within hours
- **Discord**: Use ?v=timestamp to force refresh

---

## 🚀 Production Deployment Checklist

Before deploying:
- [ ] All TypeScript errors resolved
- [ ] Environment variables set in Vercel:
  - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
  - `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
  - `NEXT_PUBLIC_SITE_URL`
- [ ] Test build locally works
- [ ] Database RLS policies support new features
- [ ] Cloudinary unsigned preset created

After deploying:
- [ ] Test audio upload with 10MB file
- [ ] Test preview card on Discord/Twitter
- [ ] Submit sitemap to Google Search Console
- [ ] Verify robots.txt accessible
- [ ] Test PWA install on mobile
- [ ] Check JSON-LD with Google validator

---

## 🔧 Debugging Tips

### Audio Won't Upload
- Check browser console for errors
- Verify Cloudinary credentials in `.env.local`
- Confirm unsigned preset exists in Cloudinary dashboard
- Try smaller file (< 5MB) first

### Preview Card Not Updating
- Social platforms cache aggressively
- Add `?v=timestamp` to URL to force refresh
- Clear Facebook/Twitter cache with their debuggers
- Wait 5-10 minutes for edge cache to clear

### Unsaved Warning Not Showing
- Check browser console for React errors
- Verify JSON.stringify works on your data
- Test with simple change (add one character)

### SEO Not Working
- Check that sitemap.xml loads
- Verify robots.txt accessible
- Use Google Rich Results Test
- Check page source for meta tags

---

## ✅ Success Criteria

All features working if:
- ✅ Audio plays persistently across sections
- ✅ Floating mini player shows and hides correctly
- ✅ Only 1 audio block allowed globally
- ✅ Unsaved changes show visual indicators
- ✅ Browser warns before leaving with unsaved changes
- ✅ Preview cards show on Discord/Twitter/LinkedIn
- ✅ Preview cards display actual user content
- ✅ Sitemap includes all profiles
- ✅ JSON-LD validates with Google
- ✅ robots.txt configured properly

---

## 📞 If Something Breaks

1. Check browser console for errors
2. Check Vercel deployment logs
3. Verify environment variables set
4. Test in incognito mode (clear cache)
5. Check Supabase RLS policies
6. Verify Cloudinary settings

Most issues are:
- Missing environment variables
- Cache not cleared
- Cloudinary preset not configured
- Browser extension blocking

---

Happy testing! 🎉
