# Input Validation & Configuration Security Audit

**Date**: August 5, 2026  
**Risks Assessed**: Input Validation (Risk #7) & Configuration (Risk #10)  
**Status**: ⚠️ **NEEDS IMPROVEMENT**

---

## Risk #7: Input Validation (Lack of Input Sanitization)

### Vietnamese Summary
> **Thiếu kiểm tra dữ liệu đầu vào**: Server nhận dữ liệu không kiểm tra kỹ → hacker nhét dữ liệu độc hại vào.

### Current Status: ⚠️ PARTIALLY PROTECTED

You have **some** validation but not comprehensive schema-based validation.

---

## Vulnerability Assessment

### ✅ SQL Injection: PROTECTED

**Status**: **SAFE** ✅

**Why**:
- You use **Supabase client** which uses parameterized queries
- No raw SQL string concatenation in your code
- PostgreSQL prepared statements prevent SQL injection

**Example (Safe)**:
```typescript
// Your code (SAFE)
await supabase
  .from('sections')
  .select('*')
  .eq('id', userInput) // Parameterized - safe from SQL injection
```

**If you were vulnerable** (you're not):
```typescript
// BAD (you don't do this)
await supabase.rpc('raw_query', {
  query: `SELECT * FROM sections WHERE id = '${userInput}'` // ❌ SQL injection
})
```

### ⚠️ NoSQL Injection: PARTIALLY PROTECTED

**Status**: **MOSTLY SAFE** ⚠️

**Current State**:
- Supabase uses PostgreSQL (not MongoDB), so classic NoSQL injection doesn't apply
- However, JSON fields (`blocks`, `content`) could be vulnerable if not validated

**Potential Risk**:
```typescript
// If user sends malicious blocks structure
{
  "blocks": [
    {
      "type": "text",
      "content": { "$ne": null } // Could bypass validation
    }
  ]
}
```

**Your Current Protection**:
- Manual type checking in some endpoints
- No comprehensive schema validation

### ❌ Type Confusion: VULNERABLE

**Status**: **NEEDS FIX** ❌

**Current Issues**:

1. **Admin Featured Endpoint** - Manual validation only:
```typescript
// Current (weak)
if (!sectionId || typeof sectionId !== 'string') {
  return NextResponse.json({ error: 'sectionId required' }, { status: 400 })
}
```

**Problem**: Doesn't check:
- UUID format validation
- Length limits
- Special characters
- Nested objects

2. **Reports Endpoint** - Missing validation:
```typescript
// Current
const { section_id, reason } = body

// ❌ Doesn't check if section_id is actually a UUID
// ❌ Doesn't prevent sending objects: { section_id: { "$ne": null } }
// ❌ No length limits
```

### ❌ Length Limits: MISSING

**Status**: **NEEDS FIX** ❌

**Vulnerable Endpoints**:

1. **Profile Update** (`/api/profile`):
```typescript
// Currently uses Zod ✅ (GOOD!)
// But check if maxLength is set
```

2. **Sections API**:
- No limit on `title` length
- No limit on `blocks` array size
- Could send 10MB JSON → database/server crash

3. **Reports API**:
- No limit on custom fields

---

## Risk #10: Configuration Security

### Vietnamese Summary
> **Cấu hình sai**: Lỗi thiết lập hệ thống (CORS, headers, error messages, RLS).

### Current Status: ⚠️ NEEDS IMPROVEMENT

---

## Configuration Vulnerability Assessment

### ❌ CORS: VULNERABLE (HIGH RISK!)

**Status**: **NEEDS IMMEDIATE FIX** ❌

**Current Issue**: **No CORS configuration at all!**

This means:
- Any website can call your API
- Credentials (cookies) might be sent cross-origin
- CSRF attacks possible

**Check**:
```bash
curl -I https://rheirs.app/api/reports
```

**Expected (missing)**:
```
Access-Control-Allow-Origin: https://rheirs.app
```

**Currently**: No CORS headers (defaults to same-origin, but not explicit)

### ✅ Security Headers: GOOD

**Status**: **PROTECTED** ✅

You have good security headers in `next.config.js`:
- ✅ `X-Frame-Options: SAMEORIGIN` (prevents clickjacking)
- ✅ `X-Content-Type-Options: nosniff` (prevents MIME sniffing)
- ✅ `X-XSS-Protection: 1; mode=block` (XSS protection)
- ✅ `Referrer-Policy` (privacy)
- ✅ `Permissions-Policy` (disables dangerous features)

**Missing (should add)**:
- ⚠️ `Content-Security-Policy` (CSP) - prevents XSS
- ⚠️ `Strict-Transport-Security` (HSTS) - forces HTTPS

### ⚠️ Error Messages: PARTIALLY SAFE

**Status**: **MOSTLY GOOD** ⚠️

**Current**:
```typescript
// Production errors (GOOD)
return NextResponse.json(
  { error: 'Failed to fetch featured sections' },
  { status: 500 }
)
```

**But some leak info**:
```typescript
// Reports endpoint
return NextResponse.json(
  { error: 'Failed to submit report', details: error.message }, // ⚠️ Leaks error
  { status: 500 }
)
```

**Recommendation**: Remove `details` in production

### ✅ HTTPS: ENFORCED

**Status**: **PROTECTED** ✅

- Vercel auto-enforces HTTPS
- HTTP requests automatically redirect to HTTPS
- TLS 1.3 enabled

### ✅ RLS (Row Level Security): ENABLED

**Status**: **PROTECTED** ✅

You have RLS policies for:
- ✅ `featured_sections` - Only admins can insert/delete
- ✅ `sections` - Users can only edit their own
- ✅ `profiles` - Users can only edit their own
- ✅ `reports` - Proper access control

**Check your RLS**:
```sql
-- Verify RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';
```

### ⚠️ Default Credentials: N/A

**Status**: **NOT APPLICABLE** ✅

- Using Supabase (managed service)
- No local databases with default passwords
- Environment variables properly set

---

## Immediate Fixes Needed

### Priority 1: Add Zod Schema Validation

**Create shared validation schemas**:

```typescript
// src/shared/lib/validation/api-schemas.ts
import { z } from 'zod'

// UUID validation helper
const uuidSchema = z.string().uuid('Invalid UUID format')

// Featured Section Schema
export const AddFeaturedSchema = z.object({
  sectionId: uuidSchema,
  categoryId: uuidSchema.optional(),
  priority: z.number().int().min(0).max(100).optional(),
  expiryHours: z.number().positive().max(8760).optional(), // Max 1 year
})

// Report Schema
export const CreateReportSchema = z.object({
  section_id: uuidSchema,
  reason: z.enum(['spam', 'harassment', 'adult_content', 'violence', 'copyright']),
})

// Section Schema (for create/update)
export const SectionSchema = z.object({
  title: z.string().min(1).max(200),
  blocks: z.array(z.any()).max(50), // Max 50 blocks
  category_id: uuidSchema,
  published: z.boolean(),
  is_nsfw: z.boolean().optional(),
})

// Profile Update Schema
export const ProfileUpdateSchema = z.object({
  display_name: z.string().min(1).max(50).optional(),
  bio: z.string().max(500).optional(),
  username: z.string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid username format')
    .optional(),
})
```

### Priority 2: Apply Validation to Endpoints

**Update Admin Featured Endpoint**:

```typescript
// src/app/api/admin/featured/route.ts
import { AddFeaturedSchema } from '@/shared/lib/validation/api-schemas'

export async function POST(request: NextRequest) {
  try {
    const userId = await requireAdminRole()
    const body = await request.json()

    // ✅ Zod validation
    const validation = AddFeaturedSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Invalid input',
          details: validation.error.issues.map(i => ({
            field: i.path.join('.'),
            message: i.message
          }))
        },
        { status: 400 }
      )
    }

    const { sectionId, categoryId, priority, expiryHours } = validation.data

    // Rest of logic...
  } catch (error: any) {
    // Don't leak error details in production
    console.error('[API] POST /api/admin/featured error:', error)
    
    return NextResponse.json(
      { error: process.env.NODE_ENV === 'production' 
          ? 'Internal server error' 
          : error.message 
      },
      { status: 500 }
    )
  }
}
```

**Update Reports Endpoint**:

```typescript
// src/app/api/reports/route.ts
import { CreateReportSchema } from '@/shared/lib/validation/api-schemas'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // ✅ Zod validation
    const validation = CreateReportSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: validation.error.issues },
        { status: 400 }
      )
    }

    const { section_id, reason } = validation.data
    // Rest of logic...
  } catch (error) {
    console.error('Report API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, // Don't leak details
      { status: 500 }
    )
  }
}
```

### Priority 3: Add CORS Configuration

**Update `next.config.js`**:

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          // CORS configuration
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NODE_ENV === 'production'
              ? 'https://rheirs.app' // Your domain only
              : 'http://localhost:3000', // Dev localhost
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization',
          },
          {
            key: 'Access-Control-Max-Age',
            value: '86400', // 24 hours
          },
        ],
      },
      {
        // Security headers for all routes
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          // ✅ ADD: Content Security Policy
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'", // Next.js needs unsafe-inline
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:", // Allow Cloudinary images
              "font-src 'self'",
              "connect-src 'self' https://*.supabase.co", // Allow Supabase
              "frame-ancestors 'self'",
            ].join('; '),
          },
          // ✅ ADD: Strict Transport Security (HSTS)
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
```

### Priority 4: Sanitize Error Messages

**Create error utility**:

```typescript
// src/shared/lib/api-errors.ts

export function sanitizeError(error: any): string {
  // In production, hide all error details
  if (process.env.NODE_ENV === 'production') {
    return 'Internal server error'
  }
  
  // In development, show details
  return error.message || String(error)
}

export function createErrorResponse(
  message: string,
  status: number = 500,
  error?: any
): NextResponse {
  console.error(`[API Error] ${message}:`, error)
  
  return NextResponse.json(
    { 
      error: process.env.NODE_ENV === 'production' 
        ? message 
        : `${message}: ${error?.message || 'Unknown error'}`
    },
    { status }
  )
}
```

**Usage**:
```typescript
import { createErrorResponse } from '@/shared/lib/api-errors'

export async function POST(request: NextRequest) {
  try {
    // ... logic
  } catch (error: any) {
    return createErrorResponse('Failed to process request', 500, error)
  }
}
```

---

## Summary & Action Plan

### Current Status

| Risk | Status | Severity |
|------|--------|----------|
| SQL Injection | ✅ Protected | N/A |
| NoSQL Injection | ⚠️ Partially Protected | Low |
| Type Confusion | ❌ Vulnerable | Medium |
| Length Limits | ❌ Missing | Medium |
| CORS | ❌ Not Configured | **HIGH** |
| Security Headers | ✅ Good (needs CSP/HSTS) | Low |
| Error Messages | ⚠️ Some leak info | Low |
| HTTPS | ✅ Enforced | N/A |
| RLS | ✅ Enabled | N/A |

### Immediate Actions (Priority Order)

**Must Fix (This Week)**:
1. ❗ **Add CORS configuration** to `next.config.js`
2. ❗ **Create Zod validation schemas** for all API endpoints
3. ❗ **Apply schema validation** to admin and reports endpoints

**Should Fix (This Month)**:
4. ⚠️ **Add CSP and HSTS headers**
5. ⚠️ **Sanitize error messages** in production
6. ⚠️ **Add length limits** to all text fields
7. ⚠️ **Add rate limiting** to prevent abuse

**Nice to Have**:
8. 📋 Create automated security tests
9. 📋 Set up security monitoring (Sentry)
10. 📋 Regular security audits

---

## Testing Your Fixes

### Test Input Validation

```bash
# Test invalid UUID
curl -X POST https://rheirs.app/api/admin/featured \
  -H "Authorization: Bearer <admin_token>" \
  -d '{"sectionId": "not-a-uuid"}'

# Expected: 400 Bad Request with validation error

# Test SQL injection attempt
curl -X POST https://rheirs.app/api/reports \
  -H "Authorization: Bearer <token>" \
  -d '{"section_id": "'; DROP TABLE reports; --", "reason": "spam"}'

# Expected: 400 Bad Request (invalid UUID format)

# Test type confusion
curl -X POST https://rheirs.app/api/admin/featured \
  -H "Authorization: Bearer <admin_token>" \
  -d '{"sectionId": {"$ne": null}}'

# Expected: 400 Bad Request (not a string)
```

### Test CORS

```bash
# Test CORS from different origin
curl -H "Origin: https://evil.com" \
  https://rheirs.app/api/reports

# Expected: No Access-Control-Allow-Origin header or rejected
```

### Test Error Sanitization

```bash
# Trigger an error
curl -X POST https://rheirs.app/api/admin/featured \
  -H "Authorization: Bearer invalid" \
  -d '{}'

# Production: Should return generic "Internal server error"
# Development: Can show detailed error
```

---

## Tools & Libraries Recommended

1. **Zod** (already installed ✅) - Schema validation
2. **@upstash/ratelimit** - Rate limiting
3. **helmet** - Security headers (if not using Next.js built-in)
4. **validator.js** - Additional validation utilities
5. **sanitize-html** - HTML sanitization (if you accept HTML input)

---

## Related Documentation

- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/)
- [Next.js Security Best Practices](https://nextjs.org/docs/app/building-your-application/configuring/security)
- [Zod Documentation](https://zod.dev/)

---

**TL;DR**: 
- ✅ SQL Injection: Protected (Supabase parameterized queries)
- ❌ Input Validation: Needs Zod schemas for all endpoints
- ❌ CORS: Not configured (HIGH RISK - fix immediately)
- ✅ Security Headers: Good (add CSP & HSTS)
- ⚠️ Error Messages: Some leak info (sanitize in production)

**Grade**: C+ (Functional but needs security hardening) ⚠️
