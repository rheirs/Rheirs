# Gallery Discovery - Setup Guide

## 🚨 Critical: Run the Database Migration First!

The gallery feature won't work until you run the migration that creates categories and other tables.

### Step 1: Run the Migration

1. Open Supabase Dashboard: https://supabase.com/dashboard
2. Go to your project → **SQL Editor**
3. Open the file: `db/migrations/002-007_gallery_discovery_combined.sql`
4. Copy the ENTIRE contents (all ~300 lines)
5. Paste into Supabase SQL Editor
6. Click **Run** (bottom right)
7. Wait for success message

**What this creates:**
- ✅ `categories` table with 8 categories (Gaming, Photography, Art, Writing, Music, Design, Technology, About)
- ✅ `subcategories` table with ~35 subcategories
- ✅ `section_views` table for tracking views
- ✅ `reports` table for content moderation
- ✅ Publishing fields added to `sections` table

---

## 🎯 Once Migration is Done

### Test the Features:

#### 1. **Copy Shareable Link**
- Go to your dashboard
- Find any section
- Click the **link icon** (🔗) in the section header
- Link copied! (Icon changes to checkmark ✓)
- Share that link: `https://rheirs.com/august/shaders`

#### 2. **Publish to Gallery**
- Click the blue **"Publish"** button in section header
- Select a category from dropdown (e.g., "🎮 Gaming")
- Optionally select a subcategory (e.g., "Minecraft")
- Click **"Publish"**
- Section now appears in `/gallery`

#### 3. **View Your Section**
- Visit `/gallery` to see all published sections
- Click a category (e.g., "Gaming") to filter
- Click your section card → opens focused view at `/s/[sectionId]`

#### 4. **Test OpenGraph Cards**
Use this tool to preview social media cards:
- **Profile card**: `https://www.opengraph.xyz/?url=https://rheirs.app/august`
- **Section card**: `https://www.opengraph.xyz/?url=https://rheirs.app/august/shaders`

The OG image should show:
- Profile: Cinematic banner, avatar, name, section pills, preview tiles
- Section: Banner background, large title, image filmstrip, creator badge

---

## 🐛 Troubleshooting

### Issue: "Failed to fetch image: Not Found"
**Cause**: OG image route is failing  
**Fix**: Check Vercel deployment logs. Likely needs environment variables or the build hasn't completed yet.

### Issue: Categories dropdown is empty
**Cause**: Migration hasn't been run  
**Solution**: Run Step 1 above ☝️

### Issue: Section link doesn't work
**Cause**: Section might not be visible  
**Fix**: Make sure section has "Visible on profile" checkbox enabled in dashboard

### Issue: OG card shows "Image is invalid"
**Possible causes**:
1. Build hasn't completed on Vercel yet (wait a few minutes)
2. Font files aren't loading (check `/public/fonts/Inter-*.woff` exist)
3. Banner or avatar images are broken URLs

**Check**: Visit the OG image URL directly in browser:
- Profile: `https://rheirs.app/august/opengraph-image`
- Section: `https://rheirs.app/august/shaders/opengraph-image`

If it shows an error page instead of an image, check Vercel function logs.

---

## 📋 Feature Checklist

- [ ] Database migration run successfully
- [ ] Categories show in Publish dialog dropdown
- [ ] Can publish a section to gallery
- [ ] Published section appears in `/gallery`
- [ ] Can click section card → opens focused view
- [ ] Copy link button works (shows checkmark when clicked)
- [ ] Section URLs work: `/august/shaders`
- [ ] Profile OG card loads: `/august/opengraph-image`
- [ ] Section OG card loads: `/august/shaders/opengraph-image`
- [ ] Can unpublish section

---

## 🎨 Categories Available (After Migration)

1. **🎮 Gaming** - Game builds, mods, shaders, gameplay
   - Minecraft, Roblox, Game Dev, Gameplay

2. **📸 Photography** - Photo essays, portfolios
   - Portraits, Landscapes, Street, Travel, Wildlife

3. **🎨 Art** - Digital art, illustrations
   - Digital Art, Pixel Art, 3D Art, Character Design, Fan Art

4. **✍️ Writing** - Stories, essays, journals
   - Short Stories, Poetry, Essays, Journals, Fan Fiction

5. **🎵 Music** - Songs, albums, playlists
   - Original Songs, Covers, Albums, Playlists, Instrumentals

6. **🎯 Design** - UI/UX, graphics
   - UI/UX, Graphics, Web Design, Logo Design, Motion Graphics

7. **💻 Technology** - Projects, code showcases
   - Web Dev, Mobile Apps, Open Source, Data Science, Hardware

8. **👤 About** - Personal introductions, bios
   - (No subcategories)

---

## 🚀 Next Steps

Once everything works:
1. Create some sections with images
2. Publish them to different categories
3. Test the shareable URLs
4. Share your profile and section links on social media
5. Check how the OG cards look in Discord/Twitter/etc.

**The gallery is your discovery engine** - it brings strangers to your content!
