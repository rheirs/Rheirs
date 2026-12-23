# Premium Implementation Checklist

**Status**: Planning → Implementation  
**Last Updated**: 2026-08-21

## Phase 1: Foundation ✅ Partially Complete

### Database ✅
- [x] Storage tracking (`storage_used_bytes` column in profiles)
- [x] Helper functions (`calculate_user_storage`, `increment_storage_usage`, `decrement_storage_usage`)
- [ ] Add `storage_quota_bytes` column (default 524288000 for free, ~10GB for premium)
- [ ] Add `is_premium` column or subscription status tracking
- [ ] Add `music_blocks_count` tracking
- [ ] Add `section_count` tracking (or calculate dynamically)

### Storage Quota Enforcement ⏳ In Progress
- [ ] **Upload endpoints enforce quota**
  - [ ] `/api/upload/gallery` - check before upload
  - [ ] `/api/upload/presign` - check before generating presigned URL
  - [ ] `/api/upload/image` - check before upload
  - [ ] Audio upload endpoint - check before upload
- [ ] **Track file sizes on upload**
  - [ ] Call `increment_storage_usage()` after successful upload
  - [ ] Store file size in block content JSON
- [ ] **Track file sizes on delete**
  - [ ] Call `decrement_storage_usage()` when images removed
  - [ ] Call `decrement_storage_usage()` when sections deleted
- [ ] **Backfill existing storage usage**
  - [ ] Run `calculate_user_storage()` for all users
  - [ ] Update `storage_used_bytes` for existing accounts

### Dashboard UI 🔨 To Build
- [ ] **Storage usage widget**
  ```
  Storage Used
  [████████░░] 245 MB / 500 MB
  49% used
  ```
- [ ] **Section count widget**
  ```
  Sections
  32 / 50 sections created
  ```
- [ ] **Upgrade CTA when approaching limits**
  ```
  ⚠️ You're using 90% of your storage
  [Upgrade to Premium] for 20x more space
  ```

### Upload Error Handling 🔨 To Build
- [ ] **Storage quota exceeded error**
  - Return clear error message: "Storage limit reached. Upgrade to Premium for 20x more space."
  - Show current usage: "You've used 512 MB of 500 MB"
- [ ] **UI upload blocker**
  - Disable upload button when at limit
  - Show upgrade modal instead of upload dialog
- [ ] **Graceful degradation**
  - Existing content stays visible
  - New uploads blocked until upgraded

### Profile Badge 🔨 To Build
- [ ] Add `is_premium` check to profile queries
- [ ] Display badge component on:
  - [ ] Profile page (`/[username]`)
  - [ ] Creator cards (gallery, discover)
  - [ ] Section pages
  - [ ] Dashboard header
- [ ] Badge design:
  ```tsx
  {isPremium && (
    <span className="text-xs bg-gradient-to-r from-purple-600 to-pink-600 
                     text-white px-2 py-0.5 rounded-full font-medium">
      ⭐ Premium
    </span>
  )}
  ```

## Phase 2: Feature Limits 🔲 Not Started

### Section Limit Enforcement
- [ ] **Verify current enforcement**
  - [ ] Check if 50-section limit exists in code
  - [ ] Search for section creation logic
  - [ ] Test: Can free user create 51st section?
- [ ] **Add enforcement if missing**
  - [ ] Block section creation at 50 for free users
  - [ ] Show counter: "32 / 50 sections"
  - [ ] Upgrade prompt when limit reached
- [ ] **Remove limit for premium**
  - [ ] Check `is_premium` before enforcing limit
  - [ ] Show "Unlimited sections" for premium users

### Music Block Limit
- [ ] **Add music block counter**
  - [ ] Track count in profiles table OR calculate dynamically
  - [ ] Count ALL music blocks across ALL sections
- [ ] **Block picker enforcement**
  - [ ] Check music block count before adding
  - [ ] Free users: max 1 block
  - [ ] Premium users: max 3-5 blocks
- [ ] **UI indicators**
  - [ ] Show "Music blocks: 1 / 1" for free users
  - [ ] Show "Music blocks: 2 / 5" for premium users
  - [ ] Disable "Audio" option in block picker when at limit
- [ ] **Upgrade prompt**
  - [ ] Modal: "Upgrade to add more music blocks"
  - [ ] Link to premium page

## Phase 3: Payment Integration 🔲 Not Started

### Stripe Setup
- [ ] Create Stripe account
- [ ] Set up products in Stripe Dashboard
  - [ ] "Rheirs Premium Monthly" - $3-5/month
  - [ ] (Optional) "Rheirs Premium Annual" - $36-50/year
- [ ] Get API keys (test + live)
- [ ] Add to `.env.local`:
  ```
  STRIPE_SECRET_KEY=sk_test_...
  STRIPE_PUBLISHABLE_KEY=pk_test_...
  STRIPE_WEBHOOK_SECRET=whsec_...
  ```

### Payment Flow
- [ ] **Pricing page** (`/premium` or `/pricing`)
  - [ ] Feature comparison table
  - [ ] "Upgrade Now" CTA
  - [ ] FAQs
- [ ] **Checkout page** (`/checkout`)
  - [ ] Stripe Checkout integration
  - [ ] Pass user ID + email to Stripe
  - [ ] Success redirect to `/dashboard?upgraded=true`
  - [ ] Cancel redirect back to `/premium`
- [ ] **Stripe webhook handler** (`/api/webhooks/stripe`)
  - [ ] `checkout.session.completed` → set user to premium
  - [ ] `customer.subscription.updated` → update premium status
  - [ ] `customer.subscription.deleted` → downgrade user
  - [ ] `invoice.payment_failed` → send warning email
- [ ] **Billing portal** (Stripe hosted)
  - [ ] Link from dashboard: "Manage Billing"
  - [ ] Let users update card, cancel subscription

### Database Updates
- [ ] **Subscription tracking**
  ```sql
  ALTER TABLE profiles
  ADD COLUMN stripe_customer_id TEXT,
  ADD COLUMN stripe_subscription_id TEXT,
  ADD COLUMN subscription_status TEXT, -- active, canceled, past_due
  ADD COLUMN subscription_start_date TIMESTAMPTZ,
  ADD COLUMN subscription_end_date TIMESTAMPTZ;
  ```
- [ ] **Storage quota updates**
  - [ ] Free: `storage_quota_bytes = 524288000` (500MB)
  - [ ] Premium: `storage_quota_bytes = 10737418240` (10GB)
- [ ] **Helper function: check if user is premium**
  ```sql
  CREATE OR REPLACE FUNCTION is_premium_user(p_user_id TEXT)
  RETURNS BOOLEAN AS $$
    SELECT subscription_status = 'active' 
    FROM profiles 
    WHERE user_id = p_user_id
  $$ LANGUAGE SQL SECURITY DEFINER;
  ```

## Phase 4: Collaboration Features 🔲 Future

### Contributor Invites (Premium-Only)
- [ ] **Database schema**
  ```sql
  CREATE TABLE section_contributors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
    contributor_user_id TEXT REFERENCES profiles(user_id),
    invited_by TEXT REFERENCES profiles(user_id),
    role TEXT DEFAULT 'contributor', -- owner, contributor
    created_at TIMESTAMPTZ DEFAULT NOW()
  );
  ```
- [ ] **Invite system**
  - [ ] Generate unique invite codes
  - [ ] Send invite links via email
  - [ ] Accept/decline invite flow
- [ ] **Permission checks**
  - [ ] Only premium users can invite contributors
  - [ ] Contributors inherit owner's tier for that section
- [ ] **Dashboard UI**
  - [ ] "Manage Contributors" page
  - [ ] List of contributors per section
  - [ ] Remove contributor button

## Phase 5: Video Blocks 🔲 Future (Build Last)

### Video Block Implementation
- [ ] **Database schema**
  - Add video block type to blocks system
  - Track video file sizes separately
- [ ] **Upload pipeline**
  - [ ] R2 storage bucket for videos
  - [ ] Optional: transcoding pipeline (FFmpeg, AWS MediaConvert)
  - [ ] Generate video thumbnails
- [ ] **Quota enforcement**
  - [ ] Per-video size cap: 50-100MB
  - [ ] Per-section count cap: 5-10 videos
  - [ ] Premium-only feature (no free tier)
- [ ] **Player component**
  - [ ] Video.js or native HTML5 player
  - [ ] Responsive video player
  - [ ] Playback controls

**NOTE**: Only build after earlier premium tiers have paying users!

---

## Current Status Summary

### ✅ Completed
- Storage tracking database schema (migration 038)
- Helper functions for storage calculations

### ⏳ In Progress  
- Need to verify upload endpoints enforce quotas
- Need to backfill storage usage for existing users

### 🔨 Next Up (Priority Order)
1. Add storage enforcement to upload endpoints
2. Build dashboard storage usage UI
3. Add profile premium badge
4. Verify/add section limit enforcement
5. Set up Stripe + payment flow

### 🔲 Future Work
- Music block limits
- Contributor invites
- Video blocks (last priority)

---

## Testing Checklist

### Storage Quota
- [ ] Free user: Upload images until 500MB limit hit
- [ ] Free user: Verify upload blocked with clear error
- [ ] Free user: Verify storage counter accurate
- [ ] Premium user: Upload images past 500MB (should work)
- [ ] Premium user: Verify 10GB limit enforced
- [ ] Delete images: Verify storage counter decreases

### Section Limits
- [ ] Free user: Create 50 sections
- [ ] Free user: Verify 51st section blocked
- [ ] Free user: Verify upgrade prompt shown
- [ ] Premium user: Create 50+ sections (should work)

### Music Blocks
- [ ] Free user: Add 1 music block (should work)
- [ ] Free user: Try to add 2nd music block (should block)
- [ ] Premium user: Add 5 music blocks (should work)
- [ ] Premium user: Try to add 6th block (should block at limit)

### Payment Flow
- [ ] Complete checkout with test card
- [ ] Verify user upgraded to premium immediately
- [ ] Verify storage quota increased to 10GB
- [ ] Cancel subscription → verify downgrade
- [ ] Failed payment → verify warning sent

---

## Rollout Plan

### Week 1: Foundation
- Implement storage enforcement
- Build dashboard UI
- Add premium badge

### Week 2: Limits
- Verify section limits
- Add music block limits
- Polish upgrade prompts

### Week 3: Payment
- Set up Stripe
- Build checkout flow
- Test webhook handling

### Week 4: Beta Launch
- Invite 10-20 beta testers
- Offer discounted rate ($2/month)
- Collect feedback
- Fix bugs

### Week 5: Public Launch
- Announce on social media
- Email existing users
- Monitor conversions
- Iterate based on data

---

**Next Action**: Start with storage enforcement in upload endpoints
