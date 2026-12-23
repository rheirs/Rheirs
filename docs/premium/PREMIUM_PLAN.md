# Rheirs Premium — Full Plan

**Last Updated**: 2026-08-21

## Tier Comparison

| Feature | Free | Premium |
|---------|------|---------|
| **Total Storage** | 500MB | 10GB |
| **Marketing Copy** | 500MB storage | 20x the storage |
| **Sections** | 50 | Unlimited |
| **Music Blocks** | 1 per profile | 3-5 per profile |
| **Video Blocks** | None | Enabled (with sub-caps) |
| **Contributor Invites** | Not available | Available |
| **Profile Badge** | None | Visible "Premium" badge |

## Key Design Decisions and Why

### 1. Storage: Total Account Cap, Not Per-File

**Decision**: Storage is tracked as a single running counter (`storage_used_bytes`) at the account level.

**Why**:
- **Simpler mental model**: Users understand "you have X MB left" vs complex per-file rules
- **Easy to enforce**: One counter to check, one place to update
- **Easy to explain**: Marketing copy writes itself ("500MB of space" / "10GB of space")
- **Easy to implement**: Single column, single query, no aggregation needed

**Free Tier: 500MB**
- Enough to experience the product properly (50-100 high-quality images)
- Not generous enough to camp on free forever
- Trivial infra cost at scale: 100 free accounts × 500MB = 50GB total (~$1/month)
- Creates clear upgrade motivation when users hit the limit

**Premium Tier: 10GB**
- Sized to real infrastructure cost, not arbitrary vibes
- At Supabase Storage pricing (~$0.021/GB/month): 10GB = ~$0.21/month raw cost
- With $3-5/month subscription price: 93-96% gross margin on storage alone
- Sustainable even with heavy premium adoption

**Marketing Copy**: 
- Don't say "10GB" → say **"20x the storage"**
- Same fact, reads as a much bigger upgrade
- Psychological impact: "20x more" > "10GB"

### 2. Sections: Confirm 50-Cap Enforcement

**Decision**: Free accounts limited to 50 sections, premium unlimited.

**Why**:
- 50 is generous enough to build a real portfolio/gallery
- Most users will hit storage limits before section limits
- Creates a clear premium benefit for power users (comic creators, galleries)

**TODO**: 
- ✅ Verify this is actually enforced in code (check profile creation, section creation API)
- ✅ Add UI indicators when approaching limit
- ✅ Block section creation at limit with upgrade prompt

### 3. Music Blocks: Raise the Ceiling, Don't Fully Gate

**Decision**: Free gets 1, premium gets 3-5 (bounded, not unlimited).

**Why**:
- **Feature discovery**: Free users can try music blocks, creates upgrade desire
- **Realistic limits**: Nobody needs 40 embedded tracks on their profile
- **Bounded is better than unlimited**: "5 music players" reads as a concrete perk
- **Cost predictability**: Each embed = YouTube API calls, bounded = predictable load

**Implementation**:
- Free: Maximum 1 music block across all sections
- Premium: Maximum 3-5 music blocks across all sections
- UI: Show "Music blocks: 1/3" counter for premium users
- Upgrade prompt when free user tries to add 2nd music block

### 4. Video Blocks: Own Separate Sub-Caps

**Decision**: Video blocks are premium-only with independent size AND count limits.

**Why**:
- **Non-linear cost risk**: Video = storage + bandwidth + possible transcoding
- **Can't use storage cap alone**: One 2GB video could consume 20% of a 10GB account
- **Need multiple guardrails**: Per-video size cap AND per-collection count cap

**Proposed Limits**:
- **Per-video size cap**: 50-100MB max per video file
- **Count cap per collection**: 5-10 videos per section max
- **Total cap**: Separate from 10GB storage quota (or counted separately)

**Why NOT unlimited**:
- "Unlimited sections + video blocks" under flat $3-5/month = open-ended liability
- One user uploading 100 videos @ 100MB each = 10GB storage + massive bandwidth
- Video bandwidth costs scale with views (unlike static images)

**Build Priority**: **LAST**
- Highest cost risk
- Most complex to implement properly
- Defer until earlier premium tiers have paying signups
- Don't build speculatively without revenue to justify infra investment

### 5. Contributor Invites: Premium-Only (Solves Exploit)

**Decision**: Only premium accounts can create contributor invites.

**Why**:
- **Closes exploit**: Free user can't get premium perks by being invited to someone's collection
- **Clean enforcement**: No complex tier mixing logic needed
- **Premium value**: Collaboration features are naturally premium-tier

**Remaining Question**: When premium owner invites free contributor, whose limits apply?

**Recommendation**: **Owner's tier governs the collection**
- Premium owner → collection is premium → all contributors can add premium features
- Simplest rule to implement and explain
- Incentivizes becoming premium to host collaborative projects
- Free users can still contribute without upgrading (good for community)

**Implementation**:
- Check: Is section owned by premium user?
- If yes → allow premium features from all contributors
- If no → enforce free-tier limits on entire collection

### 6. Profile Badge: Ship Independently

**Decision**: Premium badge visible on profiles, ship anytime.

**Why**:
- **Zero engineering cost**: Text/icon overlay, no complex logic
- **No dependencies**: Can ship before any other premium features
- **Immediate value**: Users see status immediately after upgrading
- **Social proof**: Visible badges create FOMO, drive more upgrades

**Design**:
- Small "Premium" or "⭐ Premium" badge next to username
- Visible on: Profile page, creator cards, gallery listings
- Subtle but noticeable (not obnoxious)

## Suggested Build Order

Build in phases, ship incrementally, validate with real users.

### Phase 1: Foundation (Ship First)
1. **Storage cap enforcement** 
   - Add gate checks to upload endpoints
   - Track `storage_used_bytes` counter in profiles table
   - Show storage usage in dashboard ("245 MB / 500 MB used")
   - Block uploads when limit reached with upgrade prompt

2. **Profile badge**
   - Add `is_premium` column to profiles (or check subscription status)
   - Display badge on profile, creator cards, gallery
   - Zero engineering risk, immediate visible value

3. **Section cap enforcement**
   - Verify 50-section limit is enforced for free users
   - Add counter to dashboard ("32 / 50 sections")
   - Remove limit for premium users
   - Upgrade prompt when limit reached

### Phase 2: Feature Limits (Ship After Payment Integration)
4. **Music block ceiling**
   - Add music block counter (profile-wide, not per-section)
   - Free: max 1, Premium: max 3-5
   - Show counter in block picker
   - Upgrade prompt when adding 2nd block as free user

### Phase 3: Collaboration (Ship After Validation)
5. **Contributor invites (premium-gated)**
   - Only premium users can create invites
   - Owner's tier governs collection features
   - Invite system with unique codes/links
   - Dashboard to manage contributors

### Phase 4: High-Cost Features (Ship Last)
6. **Video blocks**
   - Premium-only, behind payment wall from day 1
   - Separate size caps: 50-100MB per video
   - Separate count caps: 5-10 per section
   - Transcoding/optimization pipeline if needed
   - **Build only after earlier tiers have paying users**

## Current Implementation Status

Let me check what's already implemented:

**Storage Quota System**: ✅ Implemented (migration 038)
- `storage_used_bytes` in profiles table
- `storage_quota_bytes` (500MB default)
- Trigger functions to track usage

**TODO - Verify/Implement**:
- [ ] Upload endpoints enforce storage quota
- [ ] Dashboard shows storage usage UI
- [ ] Section count limit enforced (50 for free)
- [ ] Music block count limit
- [ ] Premium badge display
- [ ] Payment/subscription integration
- [ ] Upgrade prompts and CTAs

## Pricing Strategy

**Recommended Price Point**: $3-5 USD/month

**Why This Range**:
- Storage cost: $0.21/month (10GB @ $0.021/GB) = 93-96% margin
- Bandwidth cost: Variable but low for static images
- Competitive with similar platforms (Carrd $9-19, Linktree $5-24)
- Low enough to convert hobbyists, high enough to filter serious users
- Can offer annual discount (e.g., $36-50/year = 2 months free)

**Payment Processor**: 
- Stripe (industry standard, easy Next.js integration)
- Consider Lemon Squeezy for global VAT handling

## Migration Path

**For Existing Users Over Limits**:
- **Grandfather existing content**: Don't delete anything
- **Soft enforcement**: They keep what they have, can't add more
- **Upgrade prompts**: "You're using 1.2GB. Upgrade to continue uploading"
- **Grace period**: 30 days to upgrade before uploads blocked

**For New Users**:
- Hard limits from day 1
- Clear messaging during onboarding
- Upgrade prompts at friction points

## Success Metrics

**Track These**:
- Conversion rate: Free → Premium
- Limit hit rate: % of free users hitting storage/section/music limits
- Churn rate: Premium cancellations
- ARPU: Average revenue per user
- CAC: Customer acquisition cost
- LTV: Lifetime value

**Target Goals** (adjust after launch):
- 3-5% conversion rate (free → premium)
- <5% monthly churn
- LTV:CAC ratio > 3:1

## Legal/Compliance

**Terms of Service**:
- [ ] Update ToS with premium tier details
- [ ] Refund policy (e.g., pro-rated, 14-day window)
- [ ] Cancellation policy (immediate or end of billing period)
- [ ] Fair use policy (no abuse, no reselling, etc.)

**Data Protection**:
- [ ] Premium user data handling (GDPR compliance)
- [ ] Payment data (Stripe handles PCI compliance)
- [ ] Cancellation = what happens to data? (retain vs delete)

## Open Questions

1. **Video blocks**: Build now or wait for premium traction?
   - **Recommendation**: Wait. Too much infra cost without revenue validation.

2. **Annual vs monthly**: Offer both or monthly-only at launch?
   - **Recommendation**: Monthly-only at launch, add annual after 3 months.

3. **Free trial**: Give 7-day free premium trial?
   - **Recommendation**: No. Free tier is already generous. Premium is for serious users.

4. **Grandfather limits**: Current users over 50 sections, what happens?
   - **Recommendation**: Soft lock. Keep existing, can't add more without upgrading.

5. **Refunds**: Full refund window?
   - **Recommendation**: 14 days pro-rated refund, then no refunds.

## Next Steps

1. **Validate Existing Implementation**
   - Check migration 038 is applied
   - Test storage quota enforcement
   - Verify section limit (50) is actually enforced

2. **UI Work**
   - Dashboard storage usage indicator
   - Upgrade prompts (storage, sections, music blocks)
   - Premium badge on profiles
   - Pricing page

3. **Payment Integration**
   - Stripe account setup
   - Webhook handling (subscription created, cancelled, payment failed)
   - Billing portal integration
   - Email notifications (receipt, renewal, cancellation)

4. **Testing**
   - Test full payment flow (sandbox mode)
   - Test upgrade/downgrade flows
   - Test limit enforcement
   - Test webhooks (subscription events)

5. **Launch Prep**
   - Update ToS and Privacy Policy
   - Create marketing page
   - Email existing users about premium launch
   - Set up analytics/tracking for conversion metrics

---

**Status**: Planning phase
**Next Action**: Verify storage quota system is working, then build dashboard UI
