# Troubleshooting Guide

## Issue 1: Categories Dropdown is Empty

### Step 1: Check if categories exist
Run this in Supabase SQL Editor:
```sql
SELECT * FROM categories ORDER BY position;
```

**If 0 rows returned:**
1. Open `db/migrations/008_update_categories.sql`
2. Copy the ENTIRE contents
3. Paste into Supabase SQL Editor
4. Click "Run"
5. Refresh your dashboard page and try the Publish dialog again

**If rows are returned but dropdown is still empty:**
1. Open browser DevTools (F12)
2. Go to Console tab
3. Click "Publish" button
4. Look for any red errors
5. Share the error message

### Step 2: Test the API directly
Visit this URL in your browser:
```
https://rheirs.app/api/gallery/categories
```

**Expected response:**
```json
{
  "categories": [
    { "id": "...", "name": "Gaming", "slug": "gaming", ... },
    ...
  ]
}
```

**If you see an error**, the API route might be failing.

---

## Issue 2: Section Page is Blank

### Possible Causes:

#### A. Vercel build hasn't finished
Check: https://vercel.com/your-project/deployments
- Latest deployment should show commit `90ffc20`
- Status should be "Ready" (green checkmark)
- If still building, wait for it to complete

#### B. Section doesn't exist or isn't visible
1. Go to your Dashboard
2. Find the "Shaders" section
3. Make sure the checkbox **"Visible on profile"** is checked
4. Save if needed

#### C. Runtime error in the page
1. Open browser DevTools (F12)
2. Go to Console tab  
3. Visit `/august/shaders`
4. Look for any red errors
5. Share the error message

#### D. Check if the route exists
Visit your Vercel deployment logs:
1. Go to Vercel dashboard
2. Click your project
3. Click latest deployment
4. Click "View Function Logs"
5. Look for any errors when accessing `/august/shaders`

### Quick Test:

Try visiting these URLs and note what you see:

1. **Profile page**: `https://rheirs.app/august`
   - Should show: Profile with tabs

2. **Section page**: `https://rheirs.app/august/shaders`
   - Should show: Focused section view with creator card
   - Currently shows: (tell me what you see)

3. **API test**: `https://rheirs.app/api/gallery/categories`
   - Should show: JSON with categories array
   - Currently shows: (tell me what you see)

### Debug Steps:

**Step 1: Check Vercel build**
```
Latest commit: 90ffc20
Build status: ???
Deployment URL: ???
```

**Step 2: Check browser console**
1. Press F12
2. Go to Console tab
3. Visit `/august/shaders`
4. Copy any error messages

**Step 3: Check Network tab**
1. Press F12
2. Go to Network tab
3. Visit `/august/shaders`
4. Look for failed requests (red)
5. Click on them to see error details

---

## Quick Fixes

### If categories are empty:
```sql
-- Run in Supabase SQL Editor
DELETE FROM categories;

INSERT INTO categories (name, slug, description, icon, position) VALUES
  ('Gaming', 'gaming', 'Games, mods, shaders, worlds, and gameplay showcases', '🎮', 1),
  ('Projects', 'projects', 'Apps, websites, bots, tools, and creations', '💻', 2),
  ('Art', 'art', 'Digital art, illustrations, and creative work', '🎨', 3),
  ('Photography', 'photography', 'Photography and visual storytelling', '📸', 4),
  ('Collections', 'collections', 'Curated galleries, inspirations, and memories', '🖼️', 5),
  ('Writing', 'writing', 'Stories, essays, journals, and poetry', '✍️', 6),
  ('Music', 'music', 'Songs, albums, playlists, and covers', '🎵', 7),
  ('Design', 'design', 'UI, graphics, branding, and visual design', '🎯', 8);
```

### If section page is blank:
1. Hard refresh the page: `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
2. Clear Vercel cache: Trigger a new deployment or use "Redeploy" button
3. Check if section is visible in dashboard

---

## What to Share for Help

If still not working, please share:

1. **Categories query result**: What did `SELECT * FROM categories` show?
2. **API response**: What does `/api/gallery/categories` return?
3. **Browser console errors**: Any red errors when visiting section page?
4. **Vercel build status**: Is latest deployment (90ffc20) live and ready?
5. **Section visibility**: Is "Shaders" section marked as visible in dashboard?

This info will help me identify the exact issue!
