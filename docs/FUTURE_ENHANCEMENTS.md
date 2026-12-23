# Future Enhancements

Feature wishlist and planned improvements for Rheirs.

## High Priority

### 1. Email Notifications (Admin)
**Status:** Planned  
**Effort:** Medium  
**Impact:** High  

Implement email notifications for admins when:
- A section receives 3+ reports
- Daily report summary
- System issues/errors

**Implementation:**
- Use Resend or SendGrid
- Add `RESEND_API_KEY` to environment variables
- Update `/api/reports` to send emails
- Create email templates in `src/emails/`

**Files to modify:**
- `src/app/api/reports/route.ts` (line 130)
- `src/app/api/admin/notify/route.ts` (line 84)
- `db/migrations/006_reports.sql` (line 53)

### 2. Username Availability Checker
**Status:** Planned  
**Effort:** Low  
**Impact:** Medium

Real-time username validation during signup:
- Green checkmark if available
- Red X if taken/reserved
- Suggestions if unavailable

**Implementation:**
- Create `/api/username/check` endpoint
- Add debounced check in signup form
- Use `validateUsername()` from `reservedUsernames.ts`

### 3. Redis Rate Limiting (Distributed)
**Status:** When needed (500+ users)  
**Effort:** Medium  
**Impact:** High  

Replace in-memory rate limiting with Upstash Redis:
- Distributed rate limiting across Vercel instances
- Better performance at scale
- Persistent limits across deployments

**Implementation:**
- Sign up for Upstash Redis
- Install `@upstash/redis`
- Update `src/shared/lib/rate-limit.ts`
- Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

## Medium Priority

### 4. Profile Username Updates
**Status:** Not implemented  
**Effort:** Low  
**Impact:** Low  

Currently usernames are immutable. Consider allowing:
- One-time username change
- Cooldown period (90 days)
- Keep old username reserved for 30 days to prevent impersonation

**Implementation:**
- Remove `prevent_username_change` trigger
- Add `last_username_change_at` column
- Enforce cooldown in `/api/profile` endpoint

### 5. Section Templates
**Status:** Planned  
**Effort:** Medium  
**Impact:** Medium  

Pre-built section templates for common use cases:
- Photography Portfolio
- Music Collection
- Art Gallery
- Travel Blog
- Project Showcase

**Implementation:**
- Create template JSON files
- Add "Use Template" button in dashboard
- Pre-populate blocks based on template

### 6. Advanced Search
**Status:** Planned  
**Effort:** High  
**Impact:** Medium  

Improve discovery with:
- Full-text search across section content
- Filter by multiple tags
- Sort by relevance
- Search suggestions/autocomplete

**Implementation:**
- Use Postgres `ts_vector` for full-text search
- Add trigram indexes for fuzzy matching
- Create `/api/search` endpoint

### 7. Section Analytics
**Status:** Planned  
**Effort:** Medium  
**Impact:** Medium  

Show creators:
- View count over time (graph)
- Geographic distribution
- Referrer sources
- Popular sections

**Implementation:**
- Extend `view_tracking` table with metadata
- Create analytics aggregation functions
- Build dashboard charts

## Low Priority

### 8. Social Features
**Status:** Ideas  
**Effort:** High  
**Impact:** Varies  

Potential social features:
- Follow other creators
- Like/favorite sections
- Comments on sections
- Share to social media
- Embed sections on other sites

### 9. Premium Features
**Status:** Ideas  
**Effort:** High  
**Impact:** Revenue  

Monetization options:
- Custom domains for profiles
- Remove Rheirs branding
- Priority support
- Advanced analytics
- Video hosting
- Higher upload limits

### 10. Mobile App
**Status:** Ideas  
**Effort:** Very High  
**Impact:** High  

Native mobile apps:
- React Native or Flutter
- Camera integration for easy uploads
- Push notifications
- Offline drafts

## Quick Wins

### 11. Keyboard Shortcuts
**Status:** Easy to implement  
**Effort:** Low  
**Impact:** Low  

Dashboard keyboard shortcuts:
- `Ctrl+S` to save section
- `Ctrl+N` for new section
- `Ctrl+K` for command palette

### 12. Dark/Light Mode Toggle
**Status:** Easy to implement  
**Effort:** Low  
**Impact:** Low  

Currently dark mode only. Add:
- Toggle in navbar
- System preference detection
- Persist user choice in localStorage

### 13. Section Duplication
**Status:** Easy to implement  
**Effort:** Low  
**Impact:** Low  

Add "Duplicate" button to sections:
- Clone section with all blocks
- Rename to "Copy of [title]"
- Mark as unpublished by default

### 14. Block Reordering
**Status:** Partially implemented  
**Effort:** Low  
**Impact:** Medium  

Current up/down arrows could be improved:
- Drag and drop to reorder blocks
- Visual drop indicators
- Touch support for mobile

### 15. Undo/Redo
**Status:** Nice to have  
**Effort:** Medium  
**Impact:** Low  

Add undo/redo for section edits:
- Track edit history
- `Ctrl+Z` to undo
- `Ctrl+Y` to redo
- Max 20 steps in history

## Security Enhancements

### 16. Two-Factor Authentication
**Status:** Important for admins  
**Effort:** Medium  
**Impact:** High  

Use Supabase Auth MFA:
- Required for admin accounts
- Optional for regular users
- TOTP (authenticator apps)

### 17. Content Moderation AI
**Status:** When scaling  
**Effort:** High  
**Impact:** High  

Automated content moderation:
- Image scanning (NSFW detection)
- Text profanity filter
- Spam detection
- Auto-flag for review

### 18. CAPTCHA on Forms
**Status:** If bot attacks occur  
**Effort:** Low  
**Impact:** Medium  

Add hCaptcha or Cloudflare Turnstile:
- Signup form
- Report submission
- High-rate actions

## Infrastructure

### 19. CDN for Static Assets
**Status:** Vercel handles this  
**Effort:** None  
**Impact:** Already done  

Already using:
- ✅ Vercel Edge Network
- ✅ Cloudinary CDN for images
- ✅ Next.js Image Optimization

### 20. Database Backups
**Status:** Supabase handles this  
**Effort:** None  
**Impact:** Already done  

Supabase provides:
- ✅ Daily automatic backups
- ✅ Point-in-time recovery
- ✅ Manual backup option

## Implementation Priority Matrix

| Feature | Effort | Impact | Priority |
|---------|--------|--------|----------|
| Email Notifications | Medium | High | ⭐⭐⭐ |
| Username Checker | Low | Medium | ⭐⭐⭐ |
| Section Duplication | Low | Low | ⭐⭐ |
| Block Drag & Drop | Low | Medium | ⭐⭐ |
| Dark/Light Toggle | Low | Low | ⭐⭐ |
| Redis Rate Limiting | Medium | High | ⭐ (when needed) |
| Section Analytics | Medium | Medium | ⭐ |
| 2FA for Admins | Medium | High | ⭐ |
| Mobile App | Very High | High | Future |

## Contributing

Have an idea? Create an issue on GitHub with:
- Feature description
- Use case / problem it solves
- Rough implementation approach
- Any mockups or examples

---

**Last updated:** 2026-07-27
