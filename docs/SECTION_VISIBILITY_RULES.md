# Section Visibility Rules

## Overview

Rheirs separates **personal profiles** (your portfolio/linktree) from the **public gallery** (curated discovery feed). You can build your profile freely without moderation, but content must be approved before appearing in the gallery.

---

## Key Concepts

### Profile (Personal Showcase)
- Your personal page at `/[username]`
- Like a portfolio, linktree, or personal website
- **No moderation required** - build freely
- Sections appear immediately when `visible = true`

### Gallery (Curated Discovery)
- Public discovery feed at `/gallery`
- Curated, moderated content
- **Requires approval** - submitted content reviewed by admins
- Only approved sections appear

---

## Visibility Matrix

| Location | Viewer | Sections Shown | Filters Applied |
|----------|--------|----------------|-----------------|
| **Profile** `/[username]` | Anyone | All visible sections | `visible = true` only |
| **Gallery** `/gallery` | Anyone | Approved published only | `published = true` AND `approval_status = 'approved'` |
| **Dashboard** `/dashboard` | Owner only | ALL sections | No filters (drafts, pending, rejected, approved) |

---

## Section States & Where They Appear

### Draft (New Section)
- `published = false`
- `visible = true` (default)
- `approval_status = 'draft'`

**Appears on**:
- ✅ Your profile (if visible = true)
- ✅ Your dashboard
- ❌ Public gallery (not published)

**Use case**: Building your profile, work-in-progress content

### Visible but Not Published
- `published = false`
- `visible = true`
- `approval_status = 'draft'`

**Appears on**:
- ✅ Your profile (public portfolio)
- ✅ Your dashboard
- ❌ Public gallery (not submitted for discovery)

**Use case**: Profile-only content (bio, links, portfolio) that you don't want in the gallery

### Published & Pending Approval
- `published = true`
- `visible = true`
- `approval_status = 'pending'`

**Appears on**:
- ✅ Your profile (still visible on your personal page)
- ✅ Your dashboard
- ❌ Public gallery (waiting for admin review)

**Use case**: Submitted to gallery, awaiting moderation

### Approved (Live in Gallery)
- `published = true`
- `visible = true`
- `approval_status = 'approved'`

**Appears on**:
- ✅ Your profile
- ✅ Your dashboard
- ✅ Public gallery (discoverable)

**Use case**: Passed moderation, now in public discovery feed

### Approved but Hidden from Profile
- `published = true`
- `visible = false`
- `approval_status = 'approved'`

**Appears on**:
- ❌ Your profile (hidden from personal page)
- ✅ Your dashboard
- ✅ Public gallery (still discoverable)

**Use case**: You want content in the gallery but not cluttering your personal profile

### Rejected
- `published = false` (auto-set by moderation)
- `visible = true` (unchanged)
- `approval_status = 'rejected'`

**Appears on**:
- ✅ Your profile (still on your personal page)
- ✅ Your dashboard (with rejection reason)
- ❌ Public gallery (rejected)

**Use case**: Failed moderation but you can keep it on your profile, edit, and resubmit

---

## Common Workflows

### Workflow 1: Profile-Only User (No Gallery Submission)
1. Create sections in dashboard
2. Set `visible = true`, keep `published = false`
3. Content appears on your profile immediately
4. Never appears in gallery (you control your personal space)

**Example**: Linktree-style profile with social links, about me, portfolio

### Workflow 2: Gallery Discovery User
1. Create section in dashboard
2. Click "Publish" (sets `published = true`, `approval_status = 'pending'`)
3. Section stays on your profile during review
4. Admin approves → appears in gallery
5. Now discoverable by new audiences

**Example**: Artist sharing work in public gallery for discovery

### Workflow 3: Hybrid User
1. Some sections `published = false` (profile only)
2. Some sections `published = true` (submitted to gallery)
3. Mix of private portfolio + public discovery content

**Example**: Portfolio site + selected work submitted to gallery

---

## Why This Design?

### Profile Freedom
- Build your personal page without gatekeeping
- Immediate visibility on your own URL
- Like having your own website

### Gallery Quality
- Moderation ensures high-quality discovery feed
- Prevents spam/low-effort content in public gallery
- Protects community from inappropriate content

### Best of Both Worlds
- Express yourself freely on your profile
- Opt-in to discovery/curation when you want visibility
- Content never "disappears" - rejected gallery submissions stay on your profile

---

## Technical Implementation

### Profile Query (No Moderation)
```typescript
// src/app/(public)/[username]/page.tsx
const { data: sections } = await supabase
  .from('sections')
  .select('*')
  .eq('profile_id', profile.id)
  .eq('visible', true)
  .order('position')
// Shows ALL visible sections, regardless of published/approval status
```

### Gallery Query (Requires Approval)
```typescript
// src/app/(public)/gallery/page.tsx
const { data: sections } = await supabase
  .from('sections')
  .select('*')
  .eq('published', true)
  .eq('approval_status', 'approved')
  .order('published_at', { ascending: false })
// Only shows approved published content
```

### Dashboard Query (Owner Sees Everything)
```typescript
// src/features/sections/hooks/useSections.ts
const { data: sections } = await supabase
  .from('sections')
  .select('*')
  .eq('profile_id', id)
  .order('position')
// No filters - owner manages everything
```

---

## RLS (Row-Level Security) Policy

The database enforces access control, but the RLS policy is **permissive for profile viewing**:

```sql
CREATE POLICY "sections_select_consolidated"
ON sections FOR SELECT
USING (
  -- Public can see any section with visible = true (profiles are open)
  visible = true
  
  -- Owner can see all their own sections
  OR (auth.uid() IN (SELECT user_id FROM profiles WHERE id = sections.profile_id))
  
  -- Admin can see all for moderation
  OR EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid() AND profiles.is_admin = true
  )
);
```

**Important**: The RLS policy allows public access to visible sections. The **application layer** (gallery queries) adds the `published` and `approval_status` filters for discovery.

---

## Migration Notes

**Before this fix**: Profile pages incorrectly required `published = true AND approval_status = 'approved'`, breaking the profile-only use case.

**After this fix**: 
- Profiles show all `visible = true` sections (moderation-free)
- Gallery shows only `published = true AND approval_status = 'approved'` (moderated)

---

## Future Improvements

- [ ] "Preview Gallery Submission" - see how content will look in gallery before publishing
- [ ] Auto-approve trusted users (skip moderation queue for verified creators)
- [ ] Scheduled publishing (publish to gallery at specific time)
- [ ] Draft sharing (share preview link before going live)
- [ ] Profile themes (separate styling for profile vs gallery content)

