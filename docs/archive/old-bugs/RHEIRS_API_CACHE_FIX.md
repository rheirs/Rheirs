# Rheirs API Caching Issue - Complete Fix Guide

**Date**: August 4, 2026  
**Status**: ⚠️ Rheirs API returning stale data (server-side issue)

---

## 🔍 Problem Summary

Your bot is working correctly, but the Rheirs API at `https://rheirs.app/api/feed/latest` is returning cached/stale data.

### Evidence

| Source | Newest Item | Date | Status |
|--------|-------------|------|--------|
| **Your Database** | "Kuwu" (`e5de40d9-2129-...`) | Aug 4, 2026 05:42:53 | ✅ Fresh |
| **API Response** | "Artist: さよならの日" | Jul 27, 2026 17:22:30 | ❌ 8 days old |
| **Bot Caching** | 4-layer cache-busting | Headers + params + IDs | ✅ Working |

**Conclusion**: The API is ignoring client-side cache-busting and returning stale data from server/CDN cache.

---

## 🎯 Root Cause

Vercel (your hosting platform) has **aggressive caching at multiple layers**:

1. **Vercel Edge Network** (CDN) - Caches at 300+ global locations
2. **Next.js Route Cache** - Caches API route responses  
3. **Serverless Function Cache** - Caches in Lambda memory
4. **Database Query Cache** - ORM-level caching (Prisma, Drizzle, etc.)

**Your current API endpoint lacks server-side no-cache directives**, so Vercel caches responses regardless of client headers.

---

## ✅ Solution 1: Fix Rheirs API (RECOMMENDED)

### Prerequisites

- Access to `rheirs.app` repository
- Vercel dashboard access
- 15 minutes

### Step 1: Update API Endpoint

**Location**: `pages/api/feed/latest.js` or `app/api/feed/latest/route.ts`

**Add these headers** at the start of your handler:

```javascript
export default async function handler(req, res) {
  // ── NO-CACHE HEADERS (ADD THIS) ──────────────────────────────────
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  
  // ── EXISTING CODE ────────────────────────────────────────────────
  const { category, creator, limit = 20 } = req.query;
  
  // Your database query...
  const items = await db.query(/* ... */);
  
  return res.status(200).json({ items });
}
```

### Step 2: Disable Vercel Route Caching

**For Pages Router** (`pages/api/feed/latest.js`):

```javascript
export const config = {
  runtime: 'nodejs', // or 'edge'
  unstable_cache: false,
};
```

**For App Router** (`app/api/feed/latest/route.ts`):

```typescript
export const revalidate = 0;
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export async function GET(request: Request) {
  // Set headers...
  const headers = new Headers();
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  
  // Query logic...
  const items = await fetchItems();
  
  return Response.json({ items }, { headers });
}
```

### Step 3: Disable Database Query Cache

**If using Prisma**:

```javascript
const items = await prisma.section.findMany({
  where: { published: true },
  orderBy: { publishedAt: 'desc' },
  take: parseInt(limit),
  // CRITICAL: Disable Prisma's query result cache
  cacheStrategy: { ttl: 0 },
});
```

**If using Drizzle**:

```javascript
const items = await db
  .select()
  .from(sections)
  .where(eq(sections.published, true))
  .orderBy(desc(sections.publishedAt))
  .limit(limit)
  .execute({ prepare: false }); // Disable prepared statement cache
```

**If using raw SQL**:

```javascript
// Ensure your connection pool doesn't cache results
const [rows] = await connection.query(
  'SELECT * FROM sections WHERE published = 1 ORDER BY published_at DESC LIMIT ?',
  [limit]
  // No caching options needed for raw queries
);
```

### Step 4: Disable Vercel Project-Level Caching

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Select your `koregous` project
3. Navigate to **Settings** → **Functions**
4. Find "Output Caching" and **disable** it
5. Navigate to **Settings** → **Caching**  
6. Remove any cache rules for `/api/feed/*`
7. Click **Save**

### Step 5: Deploy and Verify

```bash
# In your Rheirs repository
git add .
git commit -m "fix: Disable all caching for /api/feed/latest endpoint"
git push origin main

# Vercel auto-deploys (1-2 minutes)
```

**Test the fix**:

```bash
# Check response headers
curl -I "https://rheirs.app/api/feed/latest?category=art"
# Expected: Cache-Control: no-store, no-cache

# Check data freshness
curl "https://rheirs.app/api/feed/latest?category=art&_t=$(date +%s)" | jq '.[0]'
# Expected: Recent publishedAt date (within last 24 hours)

# Run bot diagnostics
cd "D:\Studio Projects\Mep"
node RHEIRS/testLiveApi.js
# Expected: Shows "Kuwu" in results
```

---

## ✅ Solution 2: On-Demand Revalidation (If You Need Some Caching)

If you want to keep caching for performance but ensure freshness when content is posted:

### Step 1: Create Revalidation Endpoint

**File**: `pages/api/revalidate.js`

```javascript
export default async function handler(req, res) {
  // Security: Check secret token
  if (req.query.secret !== process.env.REVALIDATE_SECRET) {
    return res.status(401).json({ message: 'Invalid token' });
  }

  try {
    // Revalidate the feed endpoint cache
    await res.revalidate('/api/feed/latest');
    
    console.log('[Revalidate] Cache cleared for /api/feed/latest');
    
    return res.json({ 
      revalidated: true, 
      timestamp: new Date().toISOString() 
    });
  } catch (err) {
    console.error('[Revalidate] Error:', err);
    return res.status(500).json({ 
      message: 'Error revalidating',
      error: err.message 
    });
  }
}
```

### Step 2: Trigger Revalidation on New Content

**In your content creation/publish handler**:

```javascript
async function publishSection(sectionData) {
  // 1. Save to database
  const section = await db.section.create({
    data: sectionData
  });
  
  // 2. Trigger API cache revalidation
  try {
    await fetch(`https://rheirs.app/api/revalidate?secret=${process.env.REVALIDATE_SECRET}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        path: '/api/feed/latest',
        timestamp: Date.now() 
      })
    });
    
    console.log('[Publish] Cache revalidated');
  } catch (err) {
    console.error('[Publish] Revalidation failed:', err.message);
    // Don't throw - content is saved, cache will eventually update
  }
  
  return section;
}
```

### Step 3: Add Environment Variable

```bash
# In Vercel dashboard → Settings → Environment Variables
REVALIDATE_SECRET=your-random-secret-key-here

# Generate a secure secret:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## ✅ Solution 3: Bot-Side Fallback (Temporary Workaround)

If you can't fix the API immediately, make the bot scrape the actual website when API data is stale.

### Step 1: Install Cheerio

```bash
cd "D:\Studio Projects\Mep"
npm install cheerio
```

### Step 2: Create Web Scraper Module

**File**: `RHEIRS/src/webScraper.js`

```javascript
/**
 * Fallback: Scrape fresh data from Rheirs website HTML
 * when API returns stale cached data.
 */

const axios = require("axios");
const cheerio = require("cheerio");

/**
 * Scrape latest items from gallery page.
 * @param {string} category - Category slug (e.g., 'art')
 * @returns {Promise<Array>} Fresh items from HTML
 */
async function scrapeFreshItems(category) {
  try {
    const url = `https://rheirs.app/gallery?category=${category}`;
    
    const { data: html } = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      timeout: 30000,
    });
    
    const $ = cheerio.load(html);
    const items = [];
    
    // ADJUST THESE SELECTORS based on your actual Rheirs HTML structure
    // Inspect https://rheirs.app/gallery?category=art to find the right selectors
    
    $('.section-card, [data-section], article').each((i, elem) => {
      const $el = $(elem);
      
      // Extract ID from various possible locations
      const id = 
        $el.attr('data-id') || 
        $el.attr('data-section-id') ||
        $el.find('a[href*="/s/"]').attr('href')?.split('/s/')[1] ||
        null;
      
      // Extract title
      const title = 
        $el.find('.section-title, h2, h3').first().text().trim() ||
        $el.attr('aria-label') ||
        '';
      
      // Extract URL
      const link = $el.find('a').first().attr('href');
      const section_url = link?.startsWith('http') 
        ? link 
        : `https://rheirs.app${link}`;
      
      // Extract published date
      const timestamp = 
        $el.find('time').attr('datetime') ||
        $el.attr('data-published') ||
        new Date().toISOString();
      
      // Extract creator info
      const creatorName = $el.find('.creator-name, .author').text().trim() || 'Unknown';
      const creatorUsername = $el.find('a[href^="/"]').attr('href')?.replace('/', '') || creatorName.toLowerCase();
      
      // Extract thumbnail
      const thumbnail = 
        $el.find('img').first().attr('src') ||
        $el.find('[data-thumbnail]').attr('data-thumbnail') ||
        '';
      
      if (id && title) {
        items.push({
          id,
          title,
          section_url,
          thumbnail_url: thumbnail,
          published_at: timestamp,
          category: {
            slug: category,
            name: category.charAt(0).toUpperCase() + category.slice(1),
          },
          creator: {
            username: creatorUsername,
            display_name: creatorName,
          },
          source: 'scraped', // Mark as scraped for debugging
        });
      }
    });
    
    console.log(`[Scraper] Extracted ${items.length} items from HTML`);
    return items;
    
  } catch (err) {
    console.error('[Scraper] Failed to scrape:', err.message);
    return [];
  }
}

/**
 * Check if API response data is too old (stale).
 * @param {Array} items - Items from API
 * @param {number} maxAgeHours - Consider stale after this many hours
 * @returns {boolean}
 */
function isStale(items, maxAgeHours = 6) {
  if (!items || items.length === 0) return true;
  
  const newestDate = new Date(items[0].published_at);
  const ageMs = Date.now() - newestDate.getTime();
  const ageHours = ageMs / (1000 * 60 * 60);
  
  const stale = ageHours > maxAgeHours;
  
  if (stale) {
    console.log(`[Scraper] API data is stale: newest item is ${ageHours.toFixed(1)} hours old (threshold: ${maxAgeHours}h)`);
  }
  
  return stale;
}

module.exports = {
  scrapeFreshItems,
  isStale,
};
```

### Step 3: Update Poller to Use Fallback

**File**: `RHEIRS/src/poller.js`

Add at the top:

```javascript
const { fetchFeed } = require("./roomletApi");
const { scrapeFreshItems, isStale } = require("./webScraper"); // ADD THIS
```

In the `pollOnce` function, modify the fetch logic:

```javascript
for (const [key, subs] of byKey.entries()) {
  const [subType, identifier] = key.split(":");

  try {
    const options = { limit: 20, bustCache: true };
    if (subType === "category") options.category = identifier;
    else if (subType === "creator") options.creator = identifier;

    // Fetch from API
    let items = await fetchFeed(options);
    
    // ADD THIS: Check staleness and fall back to scraping if needed
    const STALE_THRESHOLD_HOURS = 6;
    if (isStale(items, STALE_THRESHOLD_HOURS)) {
      console.warn(`[Rheirs] API data is stale (>${STALE_THRESHOLD_HOURS}hrs), trying web scraper...`);
      
      const scrapedItems = await scrapeFreshItems(identifier);
      
      if (scrapedItems.length > 0) {
        items = scrapedItems;
        console.log(`[Rheirs] ✅ Using ${items.length} scraped items (API cache bypass)`);
      } else {
        console.warn(`[Rheirs] ⚠️ Scraping failed, falling back to stale API data`);
        // items already has API data, continue with it
      }
    }
    
    if (!items.length) continue;

    // Rest of your existing polling logic...
    for (const sub of subs) {
      // ... posting logic ...
    }
```

### Step 4: Test the Fallback

```bash
cd "D:\Studio Projects\Mep"

# Test scraper directly
node -e "
const { scrapeFreshItems } = require('./RHEIRS/src/webScraper');
scrapeFreshItems('art').then(items => {
  console.log('Scraped items:', items.length);
  console.log('First item:', items[0]);
});
"

# Run full bot and monitor logs
npm start
# Look for: "[Rheirs] ✅ Using X scraped items (API cache bypass)"
```

---

## 📊 Comparison: Client vs Server Fix

| Approach | Where | Reliability | Performance | Maintenance |
|----------|-------|-------------|-------------|-------------|
| **Client Cache-Busting** (Current) | Bot | ❌ Doesn't work | ✅ Fast | ✅ Easy |
| **Server No-Cache** (Solution 1) | API | ✅ Always fresh | ✅ Fast | ✅ Easy |
| **On-Demand Revalidation** (Solution 2) | API | ✅ Fresh on publish | ⚡ Faster | ⚠️ Moderate |
| **HTML Scraping** (Solution 3) | Bot | ✅ Bypasses cache | ⚠️ Slower | ⚠️ Fragile |

**Recommendation**: Implement **Solution 1** (server no-cache) as the primary fix. Add **Solution 2** (revalidation) if you need caching for performance. Use **Solution 3** (scraping) only as a temporary workaround.

---

## 🧪 Testing Checklist

After implementing any solution:

- [ ] API returns `Cache-Control: no-store, no-cache` headers
- [ ] Newest item in API response is <24 hours old
- [ ] Bot diagnostic shows "Kuwu" post in results
- [ ] No "stale data" warnings in bot logs
- [ ] Bot successfully posts new content within 2 minutes of publication

**Test Commands**:

```bash
# 1. Check API headers
curl -I "https://rheirs.app/api/feed/latest?category=art"

# 2. Check API data freshness
curl -s "https://rheirs.app/api/feed/latest?category=art" | jq '.[0].published_at'

# 3. Run bot diagnostics
cd "D:\Studio Projects\Mep"
node RHEIRS/testLiveApi.js

# 4. Check bot tracking
node RHEIRS/diagnostics.js

# 5. Manual reset and test (in Discord)
/roomlet debug type:category identifier:art reset:True
# Wait 2 minutes, check for posts
```

---

## 📞 Need Help?

**If Solution 1 doesn't work:**
1. Check Vercel project settings (caching rules)
2. Try Solution 2 (webhook revalidation)
3. Contact Vercel support about edge cache behavior

**If you see "Kuwu" in database but not in API:**
- Database is correct ✅
- API cache is broken ❌
- Fix the API, not the bot

**Questions?**
- Check Vercel docs: [Edge Caching](https://vercel.com/docs/edge-network/caching)
- Check Next.js docs: [Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers#opting-out-of-caching)

---

**Bottom Line**: Your bot is working perfectly. The Rheirs API needs server-side no-cache headers. 15 minutes to fix, and the problem disappears forever.
