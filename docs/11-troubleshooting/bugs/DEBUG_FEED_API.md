# Debug Feed API - Troubleshooting Guide

## Issue
Collection posted days ago not appearing in Discord bot, despite feed API being live.

## Diagnostic Steps

### Step 1: Test API Manually

Open these URLs in your browser or use curl:

#### Test JSON Feed
```bash
curl "https://rheirs.app/api/feed/latest?limit=20" | json_pp
```

Or visit in browser:
```
https://rheirs.app/api/feed/latest?limit=20
```

**What to check**:
- ✅ Does your collection appear in the `items` array?
- ✅ Is the `published_at` date correct?
- ✅ Is `is_nsfw` set correctly (should be `false` for most content)?
- ✅ Does the collection have a valid `thumbnail_url`?

#### Test RSS Feed
```bash
curl "https://rheirs.app/api/feed/rss?limit=20"
```

Or visit in browser:
```
https://rheirs.app/api/feed/rss?limit=20
```

**What to check**:
- ✅ Does your collection appear as an `<item>` in the XML?
- ✅ Is the `<pubDate>` correct?
- ✅ Can you see the image in the `<description>`?

### Step 2: Check Collection Published Status

The most common issue is that the collection isn't marked as published in the database.

**Check in Supabase**:
1. Go to Supabase Dashboard → Table Editor → `sections`
2. Find your section by title or ID
3. Verify these columns:
   - `published` = `true` ← **CRITICAL: Must be true!**
   - `published_at` = valid timestamp (not null)
   - `is_nsfw` = `false` (unless it's actually NSFW)
   - `category_id` = valid category ID (not null)

**SQL to check**:
```sql
SELECT 
  id,
  title,
  published,
  published_at,
  is_nsfw,
  category_id,
  created_at,
  updated_at
FROM sections
WHERE profile_id = 'YOUR_USER_ID'
ORDER BY created_at DESC
LIMIT 10;
```

### Step 3: Common Issues & Solutions

#### Issue A: Collection Not Published
**Symptom**: Collection exists but `published = false`

**Solution**: Publish the collection from your Rheirs gallery page:
1. Go to your profile on Rheirs
2. Find the section/collection
3. Click "Publish to Gallery" button
4. Verify `published = true` in database

#### Issue B: Missing `is_nsfw` Column
**Symptom**: API returns empty or errors

**Solution**: Run migration 028:
```sql
-- Check if column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'sections' AND column_name = 'is_nsfw';

-- If not exists, run migration 028
ALTER TABLE sections 
ADD COLUMN IF NOT EXISTS is_nsfw BOOLEAN DEFAULT false;

UPDATE sections SET is_nsfw = false WHERE is_nsfw IS NULL;
```

#### Issue C: RLS Policies Blocking Anonymous Access
**Symptom**: API returns empty array but data exists when logged in

**Solution**: Check RLS policies allow anonymous reads:
```sql
-- Check existing policies
SELECT * FROM pg_policies WHERE tablename = 'sections';

-- Should have a policy like this:
-- CREATE POLICY "Published sections are publicly viewable"
-- ON sections FOR SELECT
-- USING (published = true);
```

#### Issue D: Bot Tracking Issue
**Symptom**: API returns data but bot doesn't post

**Check bot logs**:
- Is the bot actually fetching the API?
- Is it comparing timestamps correctly?
- Is it filtering out your collection for some reason?

**Bot tracking logic to verify**:
```javascript
// Check if bot is using 'since' parameter correctly
const lastCheck = await getLastCheckTimestamp(); // Should persist between restarts
const response = await fetch(`${API_URL}?since=${lastCheck}&limit=20`);

// Check if bot is tracking by ID to avoid duplicates
const seenIds = await getSeenCollectionIds();
const newItems = response.items.filter(item => !seenIds.includes(item.id));
```

### Step 4: Force Fresh API Response

Clear Vercel cache by adding a unique query parameter:
```
https://rheirs.app/api/feed/latest?limit=20&_nocache=12345
```

This bypasses cache and fetches directly from database.

### Step 5: Check Bot Configuration

Verify your Discord bot is:
- ✅ Actually running (not crashed/stopped)
- ✅ Using correct API URL (`https://rheirs.app/api/feed/latest`)
- ✅ Not filtering by category you're not in
- ✅ Not filtering `nsfw=false` when your collection is marked NSFW
- ✅ Persisting last-checked timestamp correctly (not resetting on restart)
- ✅ Not hitting rate limits or blocked by firewall

## Quick Diagnostic Script

Save this as `test-feed-api.js` and run with Node.js:

```javascript
const fetch = require('node-fetch');

async function testFeedAPI() {
  console.log('Testing Rheirs Feed API...\n');
  
  try {
    // Test 1: Basic fetch
    console.log('1. Fetching latest 20 items...');
    const response = await fetch('https://rheirs.app/api/feed/latest?limit=20');
    
    if (!response.ok) {
      console.error(`❌ API returned status ${response.status}`);
      return;
    }
    
    const data = await response.json();
    console.log(`✅ API returned ${data.items.length} items`);
    console.log(`   Has more: ${data.has_more}`);
    
    if (data.items.length === 0) {
      console.error('❌ No items in feed! Check if any collections are published.');
      return;
    }
    
    // Test 2: Show most recent items
    console.log('\n2. Most recent items:');
    data.items.slice(0, 5).forEach((item, i) => {
      console.log(`   ${i + 1}. ${item.title}`);
      console.log(`      ID: ${item.id}`);
      console.log(`      Published: ${item.published_at}`);
      console.log(`      Creator: ${item.creator.username}`);
      console.log(`      NSFW: ${item.is_nsfw}`);
      console.log(`      Category: ${item.category.name}`);
      console.log(`      Images: ${item.image_count}`);
      console.log('');
    });
    
    // Test 3: Cache headers
    console.log('3. Cache headers:');
    console.log(`   Cache-Control: ${response.headers.get('cache-control')}`);
    console.log('');
    
    // Test 4: Response time
    const start = Date.now();
    await fetch('https://rheirs.app/api/feed/latest?limit=20');
    const duration = Date.now() - start;
    console.log(`4. Response time: ${duration}ms ${duration > 2000 ? '⚠️ SLOW' : '✅'}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testFeedAPI();
```

Run it:
```bash
node test-feed-api.js
```

## Expected Results

If everything is working:
```
✅ API returned 20 items
✅ Your collection appears in the list
✅ Published timestamp is correct
✅ Response time < 2 seconds
✅ Cache headers present
```

If something is wrong:
```
❌ API returned 0 items → Check if collections are published
❌ Collection not in list → Check published status and is_nsfw
❌ Response time > 5s → Apply database indexes (migration 029)
❌ Error 500 → Check Vercel logs for details
```

## Next Steps

Based on test results:
1. **Collection not in API** → Check published status in database
2. **Collection in API but bot not posting** → Debug bot tracking logic
3. **API slow/timing out** → Apply database indexes (migration 029)
4. **API returns 0 items** → Check RLS policies and published status

## Get Help

Include this info when asking for help:
- Output from `test-feed-api.js` script
- Your collection ID and title
- Screenshot of section row in Supabase (showing published, published_at, is_nsfw)
- Bot logs (if available)
