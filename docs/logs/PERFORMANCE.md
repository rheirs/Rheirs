# Rheirs Plugin Performance Guide

## Timeout Issues & Solutions

### Problem
The Rheirs API (`https://rheirs.app/api/feed/latest`) was experiencing timeout issues with the original 12-second timeout, especially during:
- Vercel serverless cold starts
- High database load
- Network latency spikes

### Bot-Side Solutions (Implemented)

#### 1. Increased Timeout (30s default)
```env
RHEIRS_API_TIMEOUT_MS=30000
```
The timeout is now configurable via environment variable and defaults to 30 seconds.

#### 2. Automatic Retry with Exponential Backoff
- Retries timeout errors automatically (default: 2 retries)
- Uses exponential backoff: 1s → 2s → 4s (max 8s)
- Configurable via environment variable:
```env
RHEIRS_API_MAX_RETRIES=2
```

#### 3. Better Error Logging
The bot now distinguishes between timeout errors and other API errors, providing clearer diagnostics.

### API-Side Optimizations (Recommended)

Since you control the Rheirs API, consider these improvements:

#### 1. Database Performance ✅ IMPLEMENTED
Database indexes have been added in migration `029_feed_api_performance_indexes.sql`:
- Index on `(published, published_at DESC, id DESC)` for main feed queries
- Index on `(category_id, published_at DESC, id DESC)` for category filtering
- Index on `(is_nsfw, published_at DESC, id DESC)` for NSFW filtering
- Composite index for category + NSFW filtering
- Index on `(id, published_at)` for cursor pagination

**To apply**: See `db/migrations/APPLY_029_PERFORMANCE_INDEXES.md`

Expected impact: 50-80% reduction in query time (typical: 2-5s → <500ms)

#### 2. Caching Strategy ✅ IMPLEMENTED
Both feed endpoints now include HTTP cache headers:
```javascript
'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
```
- Vercel Edge caches responses for 60 seconds
- Serves stale content while revalidating for up to 120 seconds
- Reduces database load and improves response times

#### 3. Response Time Monitoring ✅ IMPLEMENTED
Both APIs now log response times:
- Normal requests: `[feed/latest] Response time: 250ms`
- Slow requests (>5s): `⚠️ [feed/latest] Slow response: 8500ms`

Monitor via Vercel logs or bot logs to identify performance issues.

#### 4. Query Optimization ✅ IMPLEMENTED
- Using embedded relations (no extra round trips for profiles/categories)
- Stable cursor pagination with `(published_at, id)` tuple comparison
- Direct category filtering via `categories.slug` embedded relation

#### 5. Additional Optimizations (Optional)
#### 5. Additional Optimizations (Optional)

**Redis Caching** (overkill for current scale):
```javascript
// Example: Cache feed responses for 1-2 minutes
const cacheKey = `feed:${category}:${creator}:${limit}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const data = await fetchFromDatabase();
await redis.setex(cacheKey, 90, JSON.stringify(data)); // 90s cache
return data;
```

**Vercel Optimization**:
- **Enable Vercel Edge Caching** for the API route
- **Consider Vercel Pro** for reserved instances (no cold starts)
- **Monitor** function execution time in Vercel dashboard

#### 6. Removed: Query Optimization (Already Optimized)
The feed APIs already use best practices:
- Embedded relation queries (profiles, categories)
- Only fetches needed fields per query
- Proper use of PostgreSQL indexes

## Configuration Reference

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `RHEIRS_POLL_INTERVAL_MS` | 120000 (2min) | How often to poll for new collections |
| `RHEIRS_POST_DELAY_MS` | 3000 (3s) | Delay between posting multiple collections |
| `RHEIRS_API_TIMEOUT_MS` | 30000 (30s) | API request timeout |
| `RHEIRS_API_MAX_RETRIES` | 2 | Number of retry attempts on timeout |
| `RHEIRS_API_URL` | rheirs.app/api/feed/latest | API base URL (for testing) |

### Performance Targets

| Metric | Target | Current Status |
|--------|--------|----------------|
| API Response Time (p50) | < 2s | Monitor in Vercel |
| API Response Time (p95) | < 5s | Monitor in Vercel |
| Timeout Rate | < 1% | Monitor bot logs |
| Cold Start Impact | < 10s | Consider reserved instances |

## Monitoring & Debugging

### Bot-Side Logs
```bash
# Watch for timeouts
grep "Rheirs API" logs.txt | grep -i timeout

# Check retry attempts
grep "Rheirs API.*retrying" logs.txt
```

### API-Side (Vercel Dashboard)
1. Go to your project → Functions
2. Check "Invocations" and "Duration" metrics
3. Look for functions taking >5s
4. Review error logs for database query times

## Quick Fixes Checklist

### Bot-Side ✅ COMPLETE
- [x] Increase bot timeout to 30s
- [x] Add retry logic with exponential backoff
- [x] Make timeouts configurable

### API-Side ✅ MOSTLY COMPLETE
- [x] Add HTTP cache headers (60s cache, 120s stale-while-revalidate)
- [x] Add response time monitoring and logging
- [x] Optimize queries with embedded relations
- [x] Implement stable cursor pagination
- [ ] **TODO: Apply database indexes** (see `db/migrations/APPLY_029_PERFORMANCE_INDEXES.md`)
- [ ] Consider Vercel Pro for reserved instances (eliminates cold starts)
- [ ] Optional: Add Redis caching layer (overkill for current scale)

## Testing

Test the changes:
```bash
# Restart the bot
node index.js

# Monitor logs for timeout issues
# Should see retry attempts if timeouts occur
# Example: "[Rheirs API] Timeout (attempt 1/3), retrying in 1000ms..."
```

Stress test the API:
```bash
# Send multiple concurrent requests
for i in {1..10}; do
  curl "https://rheirs.app/api/feed/latest?category=art&limit=20" &
done
wait
```
