# Feed API Deployment Checklist

Complete guide for deploying the feed API to production.

---

## Pre-Deployment Testing

### 1. Local Testing

Run the test suite:
```bash
# Start dev server
npm run dev

# In another terminal, run tests
npm run test:feed
```

**Expected**: All 7 tests should pass ✅

### 2. Manual API Testing

Test each endpoint manually:

```bash
# JSON feed - basic
curl "http://localhost:3000/api/feed/latest?limit=5" | jq

# JSON feed - category filter
curl "http://localhost:3000/api/feed/latest?category=photography" | jq

# JSON feed - timestamp
curl "http://localhost:3000/api/feed/latest?since=2025-01-15T00:00:00Z" | jq

# RSS feed
curl "http://localhost:3000/api/feed/rss" | head -50

# RSS feed - category
curl "http://localhost:3000/api/feed/rss?category=art" | head -50
```

### 3. Database Verification

Ensure you have published content:
```sql
-- Check published sections count
SELECT COUNT(*) FROM sections WHERE published = true;

-- Check sections by category
SELECT 
  c.name AS category,
  COUNT(s.id) AS section_count
FROM sections s
JOIN categories c ON s.category_id = c.id
WHERE s.published = true
GROUP BY c.name;

-- Verify sample data
SELECT 
  id,
  title,
  category_id,
  published,
  published_at
FROM sections
WHERE published = true
ORDER BY published_at DESC
LIMIT 5;
```

**Important**: If no published sections exist, test endpoints will return empty arrays.

---

## Environment Variables

### Required Variables

Verify these are set in your production environment:

```env
# Required for feed URLs
NEXT_PUBLIC_SITE_URL=https://rheirs.app

# Supabase (should already be set)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Verification

Check environment variables are accessible:
```javascript
// In a server component or API route
console.log('Site URL:', process.env.NEXT_PUBLIC_SITE_URL)
console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
```

---

## Deployment Steps

### 1. Build Check

Ensure the build succeeds:
```bash
npm run build
```

**Expected output**: No TypeScript errors, build completes successfully.

### 2. Deploy to Vercel/Platform

```bash
# Using Vercel
vercel --prod

# Or using git push (if auto-deploy is configured)
git add .
git commit -m "feat: Add feed API for Discord bot integration"
git push origin main
```

### 3. Post-Deploy Verification

Test production endpoints:

```bash
# Replace with your actual domain
DOMAIN="https://rheirs.app"

# Test JSON feed
curl "$DOMAIN/api/feed/latest?limit=5" | jq

# Test RSS feed
curl "$DOMAIN/api/feed/rss"

# Test with category
curl "$DOMAIN/api/feed/latest?category=photography" | jq
```

---

## Monitoring & Verification

### 1. Check Vercel Logs

Monitor for errors:
```bash
vercel logs --follow
```

Look for:
- ✅ Successful API requests (200 status)
- ❌ Error responses (4xx, 5xx)
- ⚠️ Slow queries (>1000ms)

### 2. Test Error Handling

Verify error responses work correctly:

```bash
# Invalid category (should return 404)
curl -i "$DOMAIN/api/feed/latest?category=invalid-category"

# Invalid limit (should return 400)
curl -i "$DOMAIN/api/feed/latest?limit=abc"

# Future timestamp (should return empty array)
curl "$DOMAIN/api/feed/latest?since=2030-01-01T00:00:00Z" | jq
```

### 3. Performance Check

Measure response times:
```bash
# JSON feed performance
time curl "$DOMAIN/api/feed/latest?limit=20" > /dev/null

# RSS feed performance
time curl "$DOMAIN/api/feed/rss" > /dev/null
```

**Expected**: < 500ms for both endpoints

---

## RSS Feed Validation

### W3C Feed Validator

1. Go to: https://validator.w3.org/feed/
2. Enter: `https://rheirs.app/api/feed/rss`
3. Click "Check"

**Expected**: Valid RSS 2.0 feed with no errors

### Manual RSS Reader Test

Test with a feed reader:
1. Open Feedly, Inoreader, or NetNewsWire
2. Add feed: `https://rheirs.app/api/feed/rss`
3. Verify items appear with images

---

## Discord Bot Testing

### 1. MonitoRSS Test

Quick test with MonitoRSS:

1. Invite MonitoRSS to test server
2. Run: `/rss add https://rheirs.app/api/feed/rss`
3. Configure test channel
4. Publish a new section on Rheirs
5. Wait 5-15 minutes
6. Verify embed appears in Discord

### 2. Custom Bot Test (Optional)

If building custom bot:

```javascript
// Quick test script
const response = await fetch('https://rheirs.app/api/feed/latest?limit=5')
const { items } = await response.json()

console.log('Feed items:', items.length)
console.log('First item:', items[0])
```

---

## Security Checklist

### API Security

- [x] No authentication required (public API)
- [x] Input validation with Zod schemas
- [x] SQL injection prevention (Supabase client)
- [x] XML escaping for RSS feed
- [x] No sensitive data exposed in responses

### Rate Limiting

Current: None (rely on platform rate limiting)

**Future considerations**:
- Add custom rate limiting if abuse occurs
- Monitor request patterns
- Implement IP-based throttling if needed

### RLS Policies

Verify Row Level Security:
```sql
-- Test that only published sections are visible
SELECT id, published FROM sections WHERE published = false LIMIT 5;
-- Should return empty or only unpublished sections YOU own
```

---

## Performance Optimization

### Database Indexes

Verify indexes exist:
```sql
-- Check indexes on sections table
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'sections';
```

**Required indexes**:
- `published` (for filtering)
- `published_at` (for ordering)
- `category_id` (for joins)

### Caching

RSS feed includes cache headers:
```
Cache-Control: public, s-maxage=60, stale-while-revalidate=30
```

Verify caching works:
```bash
# First request
curl -I "$DOMAIN/api/feed/rss"

# Check for cache headers
# Expected: Cache-Control, Age, X-Vercel-Cache
```

---

## Rollback Plan

If issues arise:

### Option 1: Revert Deployment
```bash
# Using Vercel
vercel rollback

# Or redeploy previous commit
git revert HEAD
git push origin main
```

### Option 2: Disable Routes

Temporarily return 503:
```typescript
// src/app/api/feed/latest/route.ts
export async function GET() {
  return NextResponse.json(
    { error: 'Service temporarily unavailable' },
    { status: 503 }
  )
}
```

### Option 3: Database Rollback

No database changes were made, so no rollback needed.

---

## Post-Deployment Tasks

### 1. Update Documentation

- [ ] Add production URLs to examples
- [ ] Update README with live API links
- [ ] Create Discord announcement

### 2. Community Announcement

Share in Discord:
```markdown
🎉 **New Feature: Feed API**

Rheirs now has a feed API for integrating with Discord bots!

**JSON Feed**: `https://rheirs.app/api/feed/latest`
**RSS Feed**: `https://rheirs.app/api/feed/rss`

📚 Docs: https://github.com/your-org/roomlet/blob/main/docs/features/FEED_API.md
🤖 Bot Guide: https://github.com/your-org/roomlet/blob/main/docs/guides/DISCORD_BOT_INTEGRATION.md

Try it out and let us know what you think!
```

### 3. Monitor Initial Usage

Track for first 24 hours:
- [ ] API request count
- [ ] Error rate
- [ ] Average response time
- [ ] Popular categories
- [ ] User feedback

### 4. Create Koffy Plugin

Next steps:
- [ ] Implement Rheirs plugin in Koffy bot
- [ ] Configure polling interval (90 seconds)
- [ ] Set up Discord channel targets
- [ ] Test with real data
- [ ] Deploy bot update

---

## Troubleshooting

### Issue: Empty Feed

**Symptom**: API returns `items: []`

**Causes**:
1. No published sections in database
2. RLS policies blocking access
3. Category filter has no matches

**Fix**:
```bash
# Check published count
curl "$DOMAIN/api/feed/latest?limit=50" | jq '.items | length'

# Try without filters
curl "$DOMAIN/api/feed/latest" | jq

# Verify database
psql "postgres://..." -c "SELECT COUNT(*) FROM sections WHERE published = true;"
```

### Issue: Slow Response Times

**Symptom**: Requests take >2 seconds

**Causes**:
1. Missing database indexes
2. Large blocks payload
3. Cold start (serverless)

**Fix**:
```sql
-- Add/verify indexes
CREATE INDEX IF NOT EXISTS idx_sections_published ON sections(published);
CREATE INDEX IF NOT EXISTS idx_sections_published_at ON sections(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_sections_category_id ON sections(category_id);
```

### Issue: RSS Validation Errors

**Symptom**: W3C validator shows errors

**Causes**:
1. Unescaped XML characters
2. Invalid date format
3. Missing required fields

**Fix**:
- Review `escapeXml()` function
- Check date formatting (`toUTCString()`)
- Validate against RSS 2.0 spec

### Issue: Images Not Loading

**Symptom**: Thumbnails show broken images

**Causes**:
1. Cloudinary URLs expired/invalid
2. CORS issues
3. Fallback OG image route broken

**Fix**:
```bash
# Test thumbnail URL
curl -I "https://res.cloudinary.com/..."

# Test OG image route
curl -I "$DOMAIN/s/SECTION_ID/opengraph-image"
```

---

## Success Metrics

Track these KPIs post-deployment:

| Metric | Target | Actual |
|--------|--------|--------|
| API Response Time | <500ms | ___ |
| Error Rate | <1% | ___ |
| RSS Validation | Pass | ___ |
| Feed Items | >10 | ___ |
| Discord Bot Integration | Working | ___ |

---

## Next Steps

After successful deployment:

1. **Week 1**: Monitor usage and errors
2. **Week 2**: Gather community feedback
3. **Week 3**: Implement NSFW detection
4. **Month 2**: Design follow-button system
5. **Month 3**: Add rate limiting if needed

---

## Support

If you encounter issues:
1. Check Vercel logs
2. Test API manually with cURL
3. Review [Troubleshooting Guide](#troubleshooting)
4. Open GitHub issue with reproduction steps

---

## Deployment History

| Date | Version | Changes | Status |
|------|---------|---------|--------|
| 2025-01-15 | v1.0 | Initial release | ✅ Ready |

---

Last updated: January 15, 2025
