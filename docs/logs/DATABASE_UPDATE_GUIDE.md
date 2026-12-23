# Database Update Guide - Block System

## ⚠️ Important: Update Your Supabase Database

Since we removed the legacy section system, you need to update your Supabase database schema.

---

## 🗄️ What Changed in Database

### Old Schema (Legacy)
```sql
CREATE TABLE sections (
  ...
  type       TEXT NOT NULL,  -- 'text_list' | 'links' | 'gallery'
  content    JSONB NOT NULL, -- Different shape per type
  ...
);
```

### New Schema (Blocks)
```sql
CREATE TABLE sections (
  ...
  blocks     JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of blocks
  ...
);
```

---

## 🚀 How to Update

### Option 1: Fresh Start (Recommended if no data)

If you have **no existing data** you want to keep:

1. Go to Supabase Dashboard → SQL Editor
2. **Delete the entire `supabase-sql-rules.sql` content and replace** with the new version:
   - Copy from: `db/supabase-sql-rules.sql`
3. Click "Run"
4. Done! ✅

### Option 2: Migration (If you have existing data)

If you have existing profiles/sections:

1. Go to Supabase Dashboard → SQL Editor
2. Run the migration script:
   - Copy from: `db/migrations/001_block_based_sections.sql`
3. Click "Run"
4. This will:
   - Drop old `type` and `content` columns
   - Add new `blocks` column
   - Add constraints and indexes

---

## 📋 Step-by-Step Instructions

### 1. Open Supabase Dashboard
Go to: https://supabase.com/dashboard

### 2. Select Your Project
Click on your Rheirs project

### 3. Open SQL Editor
- Left sidebar → SQL Editor
- Click "+ New query"

### 4. Choose Your Approach

**If starting fresh:**
```sql
-- Paste the ENTIRE contents of db/supabase-sql-rules.sql
-- Then click RUN
```

**If migrating existing data:**
```sql
-- First, backup your data (optional but recommended)
-- Then paste contents of db/migrations/001_block_based_sections.sql
-- Then click RUN
```

### 5. Verify

Run this to check the schema:
```sql
\d sections
```

You should see:
- ✅ `blocks` column (jsonb)
- ❌ No `type` column
- ❌ No `content` column

---

## 🧪 Test Data

After updating, you can insert test data:

```sql
INSERT INTO sections (profile_id, title, blocks, position, visible)
VALUES (
  'YOUR_PROFILE_ID_HERE',
  'Test Section',
  '[
    {
      "id": "block-1",
      "type": "text",
      "content": {
        "text": "This is a test with **bold** text and a [link](https://example.com)"
      },
      "position": 0
    },
    {
      "id": "block-2",
      "type": "image",
      "content": {
        "image": {
          "url": "https://placehold.co/800x600",
          "caption": "Test image"
        }
      },
      "position": 1
    }
  ]'::jsonb,
  0,
  true
);
```

---

## ⚠️ Important Notes

### If You Get Errors

**"column 'type' does not exist"**
✅ Good! This means the migration worked. The old columns are gone.

**"column 'blocks' does not exist"**
❌ The migration didn't run. Try running it again.

**"constraint violation"**
Check that your blocks JSON is valid. Each block needs:
- `id` (string)
- `type` (one of: text, image, gallery, carousel, quote, divider, links)
- `content` (object)
- `position` (number)

### Backup First (Optional)

If you have existing data you care about:

```sql
-- Backup profiles
CREATE TABLE profiles_backup AS SELECT * FROM profiles;

-- Backup sections
CREATE TABLE sections_backup AS SELECT * FROM sections;
```

Then after migration, if something goes wrong:
```sql
-- Restore
DROP TABLE sections;
CREATE TABLE sections AS SELECT * FROM sections_backup;
```

---

## 🎯 What Each File Does

### `db/supabase-sql-rules.sql`
**Complete database schema** - Run this for fresh setup
- Creates tables
- Sets up RLS policies
- Creates indexes
- Adds functions and triggers
- **Updated for block system**

### `db/migrations/001_block_based_sections.sql`
**Migration script** - Run this to upgrade existing database
- Drops old columns (`type`, `content`)
- Adds new column (`blocks`)
- Preserves existing profiles and data

---

## ✅ Verification Checklist

After running the update:

- [ ] `sections` table has `blocks` column
- [ ] `sections` table does NOT have `type` column
- [ ] `sections` table does NOT have `content` column
- [ ] Can insert test section with blocks (SQL above)
- [ ] RLS policies still work (test in app)
- [ ] Your app builds without errors
- [ ] Profile pages load correctly

---

## 🆘 Troubleshooting

### App shows "column does not exist" errors
**Solution:** Run the SQL migration in Supabase

### Database shows old schema
**Solution:** You need to run the SQL update. The code change alone isn't enough.

### Lost data after migration
**Solution:** If you backed up (see above), restore from backup. Otherwise, data is gone.

### Not sure which approach to use?
- **No users yet?** → Use Option 1 (fresh start)
- **Have users?** → Use Option 2 (migration)
- **Just starting?** → Use Option 1 (fresh start)

---

## 📞 Need Help?

1. Check that SQL ran successfully (no errors in Supabase)
2. Verify schema with `\d sections`
3. Check browser console for API errors
4. Check Supabase logs for RLS policy issues

---

## 🎉 After Update

Once database is updated:
1. ✅ Push code to GitHub (already done)
2. ✅ Vercel will auto-deploy
3. ✅ App will use new block system
4. ✅ Create your first block-based section!

Enjoy the new flexible section system! 🚀
