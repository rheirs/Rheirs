# Rheirs API Issue Report: Category Feed Not Returning Recent Items

**Reporter:** Discord Bot Integration (Mep Bot - Rheirs Plugin)  
**Date:** August 3, 2026  
**Severity:** Medium - Affects RSS feed consumers and automated integrations

---

## Issue Summary

The category-filtered API endpoint (`/api/feed/latest?category=art`) is not returning the most recent items that are visible in the web UI gallery view. This causes a discrepancy between what users see on the website and what automated systems (RSS readers, Discord bots, etc.) receive from the API.

---

## Reproduction Steps

1. **Create a new collection** and tag it with category `#art`
2. **Verify on the web UI** that the collection appears in the Art gallery:
   - Navigate to: `https://rheirs.app/gallery?category=art`
   - Confirm the collection is visible at the top (most recent)
3. **Query the API endpoint**:
   ```bash
   curl "https://rheirs.app/api/feed/latest?category=art&limit=20"
   ```
4. **Observe the discrepancy**: The newly created collection does NOT appear in the API response

---

## Observed Behavior

### What the Web UI Shows (Correct)
- Collection: **"@Sufness"**
- Creator: **@kouwuu**
- Category: **Art (#art)**
- Published: **July 30, 2026 at 17:25:57 UTC**
- Status: ✅ **Visible in the gallery**

### What the API Returns (Incorrect)
```json
{
  "items": [
    {
      "id": "fe4e3801-255f-466f-b44e-fc38a751ad82",
      "title": "Artist: さよならの日",
      "published_at": "2026-07-27T17:22:30.773+00:00",
      "creator": { "username": "thesleepyking" },
      "category": { "slug": "art" }
    }
    // ... older items from July 24-27, but NOT the July 30 item
  ]
}
```

**Expected:** The July 30 collection should be the **first item** in the response  
**Actual:** The latest item is from July 27 (3 days old)

---

## Evidence

### API Response Analysis

**Endpoint Tested:**
```
GET https://rheirs.app/api/feed/latest?category=art&limit=20
```

**Response Summary:**
- Total items returned: `10`
- Newest item date: `2026-07-27T17:22:30.773Z` (July 27)
- Missing item date: `2026-07-30T17:25:57.359Z` (July 30)
- Gap: **~72 hours** between newest API item and actual newest content

### Web UI Evidence
Screenshot shows the collection "@Sufness" by @kouwuu appears in the Art category gallery at the top position, confirming it's properly categorized and should be included in the `?category=art` feed.

---

## Expected Behavior

The API should return items in **real-time** or with minimal delay (< 1 minute) to match the web UI. When a new collection is published:

1. It should appear in the web gallery immediately
2. It should appear in the API feed immediately (or within seconds)
3. **Both sources should show the same data**

---

## Impact on Integrations

This bug affects:

1. **RSS Feed Consumers** - Missing recent content
2. **Discord/Telegram Bots** - Cannot notify users about new collections
3. **Automated Archival Systems** - Incomplete data collection
4. **Third-party Apps** - Stale data display

### Real-World Impact
Our Discord bot polls the API every 2 minutes to notify users of new art collections. With this bug:
- Users don't get notified about new posts for **days**
- The bot thinks it's "caught up" because the API returns a successful response
- Manual refresh/cache busting doesn't help

---

## Diagnostic Information

### API Response Times
- Query executed: Multiple times between July 30-August 3
- Response time: ~500-800ms (normal)
- Status code: `200 OK`
- Content-Type: `application/json`

### Suspected Root Causes

1. **Stale Cache**
   - API responses might be cached at the CDN/edge level
   - Cache invalidation not triggered when new collections are published
   - Cache TTL may be set too high (days instead of seconds/minutes)

2. **Database Replication Lag**
   - Web UI reads from primary database
   - API reads from a read replica with replication delay
   - Lag could be hours/days instead of milliseconds

3. **Feed Pre-generation**
   - Category feeds might be pre-computed on a schedule
   - Background job runs every few days instead of real-time
   - Missing trigger to regenerate when new content is published

4. **Query Ordering Issue**
   - API might be sorting by a different field than `published_at`
   - Possible sort by `created_at`, `updated_at`, or `id` instead
   - New items might have inconsistent timestamp metadata

---

## Suggested Fixes

### Immediate (Cache Fix)
1. **Reduce cache TTL** for category feed endpoints to 30-60 seconds
2. **Implement cache invalidation** on collection publish
3. Add `Cache-Control: max-age=60` headers to API responses

### Short-term (Feed Generation)
1. **Switch to real-time queries** instead of pre-generated feeds
2. Add database indexes on `(category_id, published_at DESC)`
3. Ensure API and web UI use the **same database query**

### Long-term (Monitoring)
1. Add **feed staleness monitoring**
   - Alert if newest API item is > 5 minutes old
   - Compare API vs. database timestamps
2. Expose `X-Cache-Status` header for debugging
3. Add `?nocache=1` parameter for testing

---

## Workaround (For Bot Developers)

Until this is fixed, we recommend:

1. **Use creator-specific feeds** instead of category feeds:
   ```
   /api/feed/latest?creator=username
   ```
   (These appear to update more reliably)

2. **Poll more frequently** (every 30 seconds instead of 2 minutes)

3. **Add cache-busting** query parameters:
   ```
   /api/feed/latest?category=art&_t=<timestamp>
   ```

4. **Cross-check with web scraping** as a fallback (not ideal but works)

---

## Additional Context

### Test Collection Details
- **ID:** `f503064f-b791-45a7-ac3e-d1068572d39e`
- **Title:** "@Sufness"
- **Creator:** @kouwuu
- **Category:** Art (#art)
- **Published:** `2026-07-30T17:25:57.359+00:00`
- **URL:** `https://rheirs.app/s/f503064f-b791-45a7-ac3e-d1068572d39e`

### Our Integration Details
- **Bot:** Mep Discord Bot (Rheirs Plugin)
- **Poll Interval:** 2 minutes
- **Affected Subscriptions:** All category-based subscriptions
- **Working Subscriptions:** None with this bug present

---

## Diagnosis Steps (Updated)

**Run the diagnostic SQL**: `DIAGNOSE_MISSING_COLLECTION.sql`

This will check:
1. ✅ Does the collection exist with `published=true`?
2. ✅ Does it have a valid `category_id`?
3. ✅ Does the category join succeed?
4. ✅ Are RLS policies blocking anonymous access?
5. ✅ Is the `is_nsfw` column set correctly?

### Most Likely Root Causes

1. **Missing category_id** (90% probability)
   - Collection might not have `category_id` set in database
   - Web UI might use tags (#art) while API uses category_id foreign key
   - Check: `SELECT category_id FROM sections WHERE id = 'f503064f-...'`

2. **RLS Policy Issue** (5% probability)
   - Anonymous role (used by API) can't access the row
   - Authenticated role (web UI) can see it
   - Check: Query as `anon` role in SQL

3. **NSFW Flag Incorrect** (3% probability)
   - `is_nsfw` might be `true` when it should be `false`
   - API filters out NSFW by default
   - Check: `SELECT is_nsfw FROM sections WHERE id = 'f503064f-...'`

4. **Cache Issue** (2% probability)
   - Very unlikely given 3-day staleness
   - Cache TTL is 60 seconds, not days

## Request for API Team

1. **Can you confirm this is a known issue?**
2. **What is the expected cache TTL for category feeds?** (Currently 60s)
3. **Is there a webhook/real-time API we should use instead?**
4. **Can you provide an ETA for a fix?**

We're happy to help with additional testing or provide more diagnostic data if needed!

---

## Contact

- **GitHub:** (your handle)
- **Discord:** (your username)
- **Email:** (optional)

Thank you for looking into this! 🙏
