# Rheirs Security & Scalability Audit

**Date:** 2026-07-25  
**Status:** 🟡 Moderate Risk — Needs Hardening  
**Can it survive 100 users?** ✅ Yes  
**Can it survive bot attacks?** 🔴 No

---

## Executive Summary

### The Good News ✅

1. **Solid RLS foundation** — Database policies are well-designed with proper ownership checks
2. **Input validation exists** — File uploads validate type/size, URLs are sanitized
3. **No raw SQL** — Using Supabase query builder (SQL injection safe)
4. **Authentication checks** — Most API routes verify user identity
5. **Supabase handles scale** — Will easily handle 100 concurrent users

### The Bad News 🔴

1. **NO RATE LIMITING** — Any bot can spam your API endpoints
2. **NO MIDDLEWARE** — No centralized security layer
3. **Missing CSRF protection** — State-changing operations lack tokens
4. **View tracking is unauthenticated** — Can be botted to inflate metrics
5. **Report endpoint lacks rate limiting** — Can be abused to auto-unpublish content
6. **No DDoS protection** — One attacker can take down the entire site

---

## Critical Vulnerabilities (Fix Before Launch)

### 🔴 1. NO RATE LIMITING

**Attack Vector:**
```bash
# Bot can spam your API with unlimited requests
while true; do
  curl -X POST https://rheirs.app/api/views/track \
    -d '{"sectionId":"any-uuid"}' &
done
# Result: Database hammered, app crashes, bills skyrocket
```

**Impact:**
- Bots can inflate view counts infinitely
- Bots can spam reports to auto-unpublish all content
- Upload endpoints can be spammed to exhaust Cloudinary quota
- Database connection pool exhaustion → site down

**Fix Required:**
Implement rate limiting middleware using Vercel Edge Config or Upstash Redis.

---

### 🔴 2. View Tracking Has NO Authentication

**File:** `src/app/api/views/track/route.ts`

**Current Code:**
```typescript
export async function POST(request: NextRequest) {
  const { sectionId } = await request.json()
  // NO AUTH CHECK — anyone can call this
  await supabase.rpc('increment_view_count', { section_id: sectionId })
}
```

**Attack:**
```bash
# Inflate view counts for any section
for i in {1..10000}; do
  curl -X POST /api/views/track -d '{"sectionId":"victim-section-id"}'
done
```

**Fix Required:**
- Add IP-based rate limiting (max 1 view per IP per section per 5 minutes)
- Use cryptographic tokens to prevent replay attacks
- Consider using Redis to deduplicate views

---

### 🔴 3. Report System Can Auto-Unpublish Content

**File:** `src/app/api/reports/route.ts`

**Current Code:**
```typescript
const { data: reportCount } = await supabase
  .rpc('count_pending_reports', { target_section_id: section_id })

if (reportCount && reportCount >= 3) {
  // Auto-unpublish after 3 reports — NO RATE LIMITING
  await supabase
    .from('sections')
    .update({ published: false })
    .eq('id', section_id)
}
```

**Attack:**
```bash
# Attacker uses 3 different IPs to auto-unpublish any content
curl -X POST /api/reports -d '{"section_id":"target","reason":"spam"}'
curl -X POST /api/reports --proxy proxy1 -d '{"section_id":"target","reason":"spam"}'
curl -X POST /api/reports --proxy proxy2 -d '{"section_id":"target","reason":"spam"}'
# Result: Target section is now unpublished
```

**Fix Required:**
- Increase threshold to 10+ reports
- Add IP-based rate limiting (max 3 reports per IP per day)
- Require authentication for reports
- Add manual review before auto-unpublishing

---

### 🟡 4. Missing CSRF Protection

**Risk:** State-changing operations (publish, delete, upload) lack CSRF tokens.

**Attack:** Attacker hosts a malicious site that triggers actions when your users visit:
```html
<!-- Malicious site -->
<form action="https://rheirs.app/api/sections/publish" method="POST">
  <input name="sectionId" value="victim-section">
  <input name="categoryId" value="spam-category">
</form>
<script>document.forms[0].submit()</script>
```

**Fix:** Supabase auth tokens provide some protection, but add SameSite cookie settings.

---

### 🟡 5. Missing Security Headers

**Current:** No Content Security Policy, X-Frame-Options, etc.

**Fix:** Add security headers in `next.config.js`:
```javascript
module.exports = {
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
      ]
    }]
  }
}
```

---

## What's Working Well ✅

### 1. Row Level Security (RLS) Policies

**Strong ownership checks:**
```sql
CREATE POLICY "sections_update_own" ON sections
  FOR UPDATE
  USING (
    auth.uid() = (SELECT user_id FROM profiles WHERE id = profile_id LIMIT 1)
  );
```

✅ Users can only modify their own content  
✅ Public can only read published sections  
✅ Cascading deletes configured correctly

### 2. Input Validation

**File uploads validate:**
- ✅ File type (ALLOWED_TYPES whitelist)
- ✅ File size (10 MB limit)
- ✅ Authentication before upload
- ✅ User-scoped Cloudinary folders

**URL sanitization:**
- ✅ Blocks `javascript:` URIs
- ✅ Allows only `http:` and `https:`
- ✅ Returns safe fallback on invalid input

### 3. No SQL Injection Risk

✅ All queries use Supabase query builder (parameterized)  
✅ No raw SQL in API routes  
✅ Database functions use `SECURITY DEFINER` with `SET search_path`

### 4. Scalability at 100 Users

✅ Supabase handles 100 concurrent users easily  
✅ Next.js 14 with proper caching (ISR/SSR)  
✅ Cloudinary handles image delivery  
✅ Indexes on critical queries  
✅ Composite indexes for profile+position queries

---

## Scalability Assessment

### Can Rheirs Handle 100 Users? ✅ YES

**Infrastructure:**
- **Supabase Free Tier:** Handles 500 MB database, 5 GB bandwidth/month
- **Vercel Free Tier:** 100 GB bandwidth/month, serverless functions auto-scale
- **Cloudinary Free Tier:** 25 GB storage, 25 GB bandwidth/month

**Assuming average user:**
- 10 sections per user
- 5 images per section (2 MB each)
- 100 page views per month per user

**Resource Usage:**
- Database: 100 users × 10 sections × 5 KB = 5 MB (well under 500 MB)
- Images: 100 users × 50 images × 2 MB = 10 GB (within Cloudinary free tier)
- Bandwidth: 100 users × 100 views × 500 KB = 5 GB (within Vercel free tier)

**Verdict:** 100 users is **no problem** with current infrastructure.

---

### Can Rheirs Survive Bot Attacks? 🔴 NO

**Without rate limiting:**
- Single bot can make 1000 requests/second
- View tracking can be spammed infinitely
- Reports can auto-unpublish all content
- Database connections exhausted → site crashes

**With Vercel Free Tier:**
- No built-in DDoS protection
- No rate limiting at edge
- Function invocations can exhaust quota (100 GB bandwidth)

**Verdict:** One motivated attacker can take down the site or inflate costs significantly.

---

## Recommended Hardening (Priority Order)

### Priority 1: Rate Limiting (CRITICAL)

**Add Upstash Redis for rate limiting:**

```bash
npm install @upstash/ratelimit @upstash/redis
```

**Create middleware:**
```typescript
// src/middleware.ts
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '10 s'), // 10 requests per 10 seconds
  analytics: true,
})

export async function middleware(request: NextRequest) {
  const ip = request.ip ?? '127.0.0.1'
  const { success } = await ratelimit.limit(ip)

  if (!success) {
    return new Response('Too Many Requests', { status: 429 })
  }

  return NextResponse.next()
}

export const config = {
  matcher: '/api/:path*',
}
```

**Cost:** Upstash Free Tier = 10,000 requests/day (enough for MVP)

---

### Priority 2: View Tracking Protection

**Add IP-based deduplication:**

```typescript
// src/app/api/views/track/route.ts
export async function POST(request: NextRequest) {
  const { sectionId } = await request.json()
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown'

  // Check if this IP has viewed this section in the last 5 minutes
  const cacheKey = `view:${sectionId}:${ip}`
  const redis = Redis.fromEnv()
  const cached = await redis.get(cacheKey)

  if (cached) {
    return NextResponse.json({ success: true, cached: true })
  }

  // Increment view count
  await supabase.rpc('increment_view_count', { section_id: sectionId })

  // Cache this IP+section for 5 minutes
  await redis.setex(cacheKey, 300, '1')

  return NextResponse.json({ success: true })
}
```

---

### Priority 3: Report System Hardening

**Changes needed:**
1. ✅ Require authentication for reports
2. ✅ Limit to 3 reports per user per day
3. ✅ Increase auto-unpublish threshold to 10 reports
4. ✅ Add manual review queue for admins

```typescript
// Before auto-unpublishing:
if (reportCount >= 10) {
  // Don't auto-unpublish — flag for review
  await supabase
    .from('sections')
    .update({ flagged_for_review: true })
    .eq('id', section_id)
}
```

---

### Priority 4: Security Headers

**Add to `next.config.js`:**

```javascript
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}
```

---

### Priority 5: CORS Configuration

**Add to API routes that need it:**

```typescript
export async function POST(request: Request) {
  // Add CORS headers for cross-origin requests
  const headers = {
    'Access-Control-Allow-Origin': 'https://rheirs.app',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers })
  }

  // ... rest of handler
}
```

---

## Monitoring & Alerting (Future)

**Add these tools before scale:**

1. **Sentry** — Error tracking and performance monitoring
2. **Vercel Analytics** — Traffic patterns and bottlenecks
3. **Supabase Dashboard** — Database connection pool usage
4. **Upstash Analytics** — Rate limit hit rates

**Key metrics to track:**
- API response times (should be < 500ms)
- Database query times (should be < 100ms)
- Failed authentication attempts (indicator of attacks)
- 429 rate limit responses (tune limits accordingly)

---

## Cost Estimates at Scale

### 100 Users (Current Target)
- Vercel: **$0/month** (Free tier)
- Supabase: **$0/month** (Free tier)
- Cloudinary: **$0/month** (Free tier)
- Upstash: **$0/month** (Free tier)

**Total: $0/month**

### 1,000 Users
- Vercel: **$20/month** (Pro plan)
- Supabase: **$25/month** (Pro plan)
- Cloudinary: **$0/month** (Still within free tier)
- Upstash: **$0/month** (Still within free tier)

**Total: $45/month**

### 10,000 Users
- Vercel: **$20/month** (Pro plan, serverless scales)
- Supabase: **$99/month** (Database + bandwidth)
- Cloudinary: **$89/month** (Advanced plan)
- Upstash: **$10/month** (Rate limiting at scale)

**Total: $218/month**

---

## Immediate Action Items

### Before Public Launch:

1. **Add rate limiting middleware** (Priority 1)
2. **Fix view tracking** with IP deduplication (Priority 2)
3. **Harden report system** (Priority 3)
4. **Add security headers** (Priority 4)
5. **Set up error monitoring** (Sentry free tier)

### Time Estimate:
- Rate limiting: 2 hours
- View tracking fix: 1 hour
- Report system hardening: 1 hour
- Security headers: 30 minutes
- Testing: 2 hours

**Total: 6.5 hours of work to ship securely**

---

## Conclusion

**Can Rheirs survive 100 users?**  
✅ **YES** — Infrastructure and database design will handle this easily.

**Can Rheirs survive bot attacks?**  
🔴 **NO** — Without rate limiting, a single attacker can:
- Crash the site
- Inflate view counts
- Auto-unpublish all content
- Exhaust your free tier quotas

**Recommendation:**  
Spend 6-7 hours implementing the Priority 1-3 fixes before any public launch. This will take you from "moderate risk" to "production-ready" security posture.

**The good news:**  
Your RLS policies and database design are solid. The fixes are all at the API/middleware layer and don't require database migrations.

---

**Want me to implement these fixes?** I can add rate limiting, harden view tracking, and add security headers right now.
