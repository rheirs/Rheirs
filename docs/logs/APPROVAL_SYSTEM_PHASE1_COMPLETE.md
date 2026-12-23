# Publish Approval System - Phase 1 Complete ✅

## Status: COMPLETE and DEPLOYED

**Commit**: `7beda00` - "Phase 1: Publish approval system - core infrastructure"  
**Build**: ✅ Passing  
**Deployment**: ✅ Auto-deployed to Vercel  

---

## What Was Implemented

### 1. Database Schema ✅
**File**: `db/migrations/037_publish_approval_system.sql`

- Added `approval_status` column: `'draft' | 'pending' | 'approved' | 'rejected'`
- Added tracking fields:
  - `submitted_at` - When user submitted for review
  - `reviewed_at` - When admin reviewed
  - `reviewed_by` - Admin user ID who reviewed
  - `rejection_reason` - User-facing explanation (shown to creator)
  - `admin_notes` - Internal notes (admin-only)
- Created indexes for fast queue queries
- Updated RLS policies to require `approval_status = 'approved'` for public gallery
- Grandfathered existing published sections as `'approved'`

### 2. API Endpoints ✅

#### `/api/sections/submit` (POST)
**Purpose**: Users submit sections for admin review  
**Logic**:
- Validates user owns section
- Requires at least 1 block of content
- Sets `approval_status = 'pending'`
- Sets `submitted_at = NOW()`
- Clears old rejection reasons

#### `/api/admin/queue` (GET)
**Purpose**: Admins view pending submissions  
**Features**:
- Filter by newest/oldest
- Filter by category
- Filter by NSFW status
- Pagination support
- Returns creator info with each section

#### `/api/admin/queue/approve` (POST)
**Purpose**: Admin approves a section  
**Logic**:
- Sets `approval_status = 'approved'`
- Sets `published = true`
- Sets `published_at = NOW()`
- Records admin ID and optional notes
- Revalidates gallery cache

#### `/api/admin/queue/reject` (POST)
**Purpose**: Admin rejects a section  
**Logic**:
- Sets `approval_status = 'rejected'`
- Requires rejection reason (user-facing)
- Optional admin notes (internal)
- Section returns to draft state
- User can edit and resubmit

### 3. Dashboard UI Updates ✅

#### Status Badges
Sections now show clear status indicators:
- ⏳ **Pending Review** (yellow) - Awaiting admin approval
- ✓ **Published** (green) - Approved and live in gallery
- ✗ **Rejected** (red) - Rejected with reason shown

#### Rejection Display
When rejected, prominent alert shows:
```
🛡️ Section Rejected
[Rejection reason from admin]
Edit your section and click "Resubmit" to try again.
```

#### Button Logic
- **Draft** sections → "Submit for Review" button
- **Pending** sections → "Awaiting approval..." (no action)
- **Rejected** sections → "Resubmit" button
- **Approved** sections → "Unpublish" button

### 4. PublishDialog Updates ✅

Changed from direct publish to submission workflow:
- Dialog title: "Submit for Review"
- Button text: "Submit for Review"
- Success message: "Section submitted for admin review!"
- Info text: "Your section will be reviewed by an admin..."
- Automatically sets metadata (category, NSFW, tags) then submits

### 5. Admin Navigation ✅

Added "Queue" link to admin navbar:
- Desktop: Yellow "ADMIN Queue" link
- Mobile: Accessible in mobile menu
- Positioned next to existing "Reports" link

### 6. TypeScript Types ✅

Updated `Section` interface with approval fields:
```typescript
approval_status?: 'draft' | 'pending' | 'approved' | 'rejected'
submitted_at?: string | null
reviewed_at?: string | null
reviewed_by?: string | null
rejection_reason?: string | null
admin_notes?: string | null
```

---

## Migration Status

### ⚠️ MIGRATION 037 NEEDS TO BE APPLIED

**Action Required**: Run migration in Supabase SQL Editor

**Steps**:
1. Open Supabase Dashboard → SQL Editor
2. Copy contents of `db/migrations/037_publish_approval_system.sql`
3. Paste and click "Run"
4. Verify with test query (see `APPLY_037_APPROVAL_SYSTEM.md`)

**What It Does**:
- Adds 6 new columns to `sections` table
- Creates 3 indexes for performance
- Updates RLS policies
- Auto-approves all existing published sections

**Time**: ~30 seconds

---

## User Flow (After Migration)

### For Creators:
1. Create section in dashboard
2. Click "Submit for Review"
3. Select category, add tags, mark NSFW if needed
4. Section shows "⏳ Pending Review"
5. Wait for admin approval
6. If approved → appears in gallery with "✓ Published" badge
7. If rejected → shows rejection reason, can edit and resubmit

### For Admins (Phase 2):
1. Visit `/admin/queue`
2. See list of pending submissions
3. Preview section content
4. Approve or reject with reason
5. Section updates instantly

---

## What's NOT in Phase 1

### Still TODO (Phase 2):
- [ ] Admin queue UI page (`/admin/queue`)
- [ ] Section preview modal
- [ ] Batch approve/reject actions
- [ ] Filter controls (category, NSFW, date)
- [ ] Queue counter badge

### Optional (Phase 3):
- [ ] In-dashboard notifications
- [ ] Email notifications
- [ ] Approval statistics
- [ ] Auto-approval for trusted users

---

## Testing Checklist

### After Applying Migration 037:

#### Test as User:
- [ ] Create new section
- [ ] Verify "Submit for Review" button appears
- [ ] Submit section
- [ ] Verify "⏳ Pending Review" badge shows
- [ ] Verify section NOT visible in public gallery
- [ ] Check `/dashboard` shows submission status

#### Test as Admin:
- [ ] Call `/api/admin/queue` endpoint manually
- [ ] Verify pending sections returned
- [ ] Approve a section via `/api/admin/queue/approve`
- [ ] Verify section appears in gallery
- [ ] Reject a section via `/api/admin/queue/reject`
- [ ] Verify rejection reason saves

#### Test Gallery Visibility:
- [ ] Log out (anonymous user)
- [ ] Visit `/gallery`
- [ ] Verify only `approval_status = 'approved'` sections show
- [ ] Verify pending sections NOT visible

---

## Database Queries for Testing

### Check Approval Status Distribution
```sql
SELECT approval_status, COUNT(*) as count
FROM sections
GROUP BY approval_status;
```

### View Pending Queue
```sql
SELECT 
  s.id,
  s.title,
  s.approval_status,
  s.submitted_at,
  p.username
FROM sections s
JOIN profiles p ON p.id = s.profile_id
WHERE s.approval_status = 'pending'
ORDER BY s.submitted_at DESC;
```

### Check RLS Policy Working
```sql
-- As anonymous user, should only see approved
SET ROLE anon;
SELECT id, title, approval_status 
FROM sections 
WHERE published = true;
-- All should have approval_status = 'approved'
```

---

## API Endpoint Examples

### Submit Section for Review
```bash
curl -X POST https://rheirs.vercel.app/api/sections/submit \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"sectionId": "uuid-here"}'
```

### Get Pending Queue (Admin)
```bash
curl https://rheirs.vercel.app/api/admin/queue?filter=newest&limit=10 \
  -H "Cookie: sb-access-token=..."
```

### Approve Section (Admin)
```bash
curl -X POST https://rheirs.vercel.app/api/admin/queue/approve \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"sectionId": "uuid-here", "adminNotes": "Great content!"}'
```

### Reject Section (Admin)
```bash
curl -X POST https://rheirs.vercel.app/api/admin/queue/reject \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-access-token=..." \
  -d '{"sectionId": "uuid-here", "reason": "Too pornographic", "adminNotes": "Explicit content"}'
```

---

## Security Notes

### Admin Authentication:
- All admin endpoints use `checkAdminRole()` from `@/shared/lib/auth/admin-auth`
- Checks both JWT `app_metadata.role` AND database `profiles.is_admin`
- Returns 403 if not admin

### User Authorization:
- Users can only submit their own sections
- Ownership verified via `profile_id` match
- Cannot submit other users' sections

### RLS Policies:
- Anonymous users: Only see `approved` sections
- Authenticated users: See own sections (any status)
- Admins: See all sections (any status)

---

## Performance Notes

### Indexes Created:
```sql
-- Fast pending queue queries
CREATE INDEX idx_sections_approval_status 
ON sections(approval_status) 
WHERE approval_status = 'pending';

-- Fast sorting by submission time
CREATE INDEX idx_sections_submitted_at 
ON sections(submitted_at DESC) 
WHERE approval_status = 'pending';

-- Fast sorting by review time
CREATE INDEX idx_sections_reviewed_at 
ON sections(reviewed_at DESC) 
WHERE approval_status IN ('approved', 'rejected');
```

### Cache Revalidation:
Approving a section triggers:
- `revalidatePath('/gallery')`
- `revalidatePath('/discover-list')`
- `revalidatePath('/(public)', 'layout')`

---

## Files Changed

### New Files:
- `db/migrations/037_publish_approval_system.sql`
- `db/migrations/APPLY_037_APPROVAL_SYSTEM.md`
- `PUBLISH_APPROVAL_SYSTEM_DESIGN.md`
- `src/app/api/sections/submit/route.ts`
- `src/app/api/admin/queue/route.ts`
- `src/app/api/admin/queue/approve/route.ts`
- `src/app/api/admin/queue/reject/route.ts`
- `APPROVAL_SYSTEM_PHASE1_COMPLETE.md` (this file)

### Modified Files:
- `src/shared/lib/types.ts` (added approval fields)
- `src/features/sections/components/BlockSectionEditor.tsx` (status badges, rejection display)
- `src/features/sections/components/PublishDialog.tsx` (submit workflow)
- `src/shared/components/Navbar.tsx` (admin queue link)

---

## Next Steps

### Immediate (Required):
1. **Apply Migration 037** in Supabase (5 minutes)
2. **Test submission flow** with test account (10 minutes)
3. **Test admin endpoints** manually (10 minutes)

### Phase 2 (Admin Queue UI):
1. Create `/admin/queue` page
2. Implement section preview modal
3. Add approve/reject UI buttons
4. Add filters and pagination
5. Add queue count badge

**Estimated Time**: ~3 hours

### Phase 3 (Polish):
1. In-dashboard notifications
2. Email notifications (optional)
3. Approval statistics dashboard
4. Auto-approval system for trusted users

**Estimated Time**: ~3 hours

---

## Success Metrics

### Before Approval System:
- ❌ All content instantly public
- ❌ No quality control
- ❌ Risk of inappropriate content
- ❌ No moderation workflow

### After Phase 1:
- ✅ All submissions reviewed before public
- ✅ Clear rejection feedback to creators
- ✅ Admin control over gallery content
- ✅ Legal protection (review before publish)
- ✅ Maintain NSFW-friendly but not pornographic

---

**Phase 1 Status**: ✅ **COMPLETE**  
**Ready for**: Migration 037 application → Phase 2 implementation  
**Build**: Passing  
**Deployment**: Live on Vercel
