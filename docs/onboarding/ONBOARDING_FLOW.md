# New User Onboarding Flow

## Overview

The new onboarding flow addresses the user drop-off problem by providing a **guided, instant-gratification experience** for new users. Instead of landing on a blank dashboard, users are immediately shown a complete, pre-filled profile they can explore and share.

## The Problem

**Before:** Users signed up → landed on empty dashboard → faced blank canvas → confused about what to do → dropped off

**After:** Users sign up → upload avatar (optional) → land on pre-filled profile → see complete example → understand possibilities → engage

## Flow Steps

### 1. **Sign Up** (`/signup`)
- User fills out signup form (email, password, username)
- Creates auth account
- Creates profile record

### 2. **Template Section Creation** (Automatic)
- Backend automatically creates "Welcome to Rheirs" section
- Pre-filled with example blocks:
  - **Text Block**: Welcome message explaining Rheirs
  - **Links Block**: Dashboard, Gallery, Terms, Developer profile
  - **Quote Block**: Contact email
  - **Divider**: Visual separator
  - **Audio Block**: Sample music player
  - **Gallery Block**: 9 sample images in 3-column grid
- Section is **auto-published** so it's immediately visible
- Position: 0 (first section)

### 3. **Avatar Upload Dialog** (Optional)
- Modal appears after successful signup
- User can upload profile photo or skip
- Uses `/api/upload/avatar` endpoint
- Updates profile with avatar URL
- Dismissible - doesn't block user

### 4. **Redirect to Profile** (Immediate Value)
- User lands on `/{username}` (their public profile page)
- Sees their complete, pre-filled profile with template section
- Can immediately share this URL with others
- **Key insight**: Users see value before needing to understand the tool

## Technical Implementation

### Files Created

#### 1. `src/shared/components/AvatarUploadDialog.tsx`
- Modal dialog for avatar upload
- File validation (type, size)
- Image preview before upload
- Skip option for users who want to continue

#### 2. `src/app/api/onboarding/setup/route.ts`
- API endpoint: `POST /api/onboarding/setup`
- Creates template section for new users
- Checks for existing sections (prevents duplicates)
- Returns profile ID and username for redirect

#### 3. `src/shared/constants/onboarding-template.ts`
- Template data structure
- `createOnboardingBlocks()`: Generates all template blocks
- `createOnboardingSection()`: Wraps blocks into section structure
- `TEMPLATE_GALLERY_IMAGES`: Array of sample image URLs

#### 4. Database Migration: `db/migrations/047_onboarding_tracking.sql`
- Adds `onboarding_completed` field
- Adds `onboarding_completed_at` timestamp
- Index for querying incomplete onboarding
- Backfills existing users

### Files Modified

#### `src/app/(public)/signup/page.tsx`
- Imports `AvatarUploadDialog`
- Adds state: `showAvatarDialog`, `createdUsername`
- Calls `/api/onboarding/setup` after profile creation
- Shows avatar dialog after template creation
- Redirects to profile page (`/{username}`) instead of dashboard

## Content Customization

### Update Template Images

Edit `src/shared/constants/onboarding-template.ts`:

```typescript
export const TEMPLATE_GALLERY_IMAGES = [
  'https://your-r2-bucket.com/sample1.jpg',
  'https://your-r2-bucket.com/sample2.jpg',
  // ... 9 total images
]
```

### Update Template Text

Edit the text block in `createOnboardingBlocks()`:

```typescript
{
  type: 'text',
  content: {
    text: `Your custom welcome message here...`
  }
}
```

### Update Links

Edit the links block:

```typescript
{
  type: 'links',
  content: {
    links: [
      {
        title: 'Your Link',
        url: 'https://your-url.com',
        icon: 'icon-name',
      },
    ]
  }
}
```

### Update Audio Track

Edit the audio block:

```typescript
{
  type: 'audio',
  content: {
    audioUrl: 'https://your-audio-url.mp3',
    audioTitle: 'Your Song',
    audioArtist: 'Your Artist',
    audioCoverUrl: 'https://your-cover-image.jpg',
  }
}
```

## User Journey Comparison

### OLD FLOW
```
Sign up → Dashboard (empty) → "Add Section" button → Manual creation → Block building → Publish → Share
         ↓
    User drops off (no guidance, blank canvas)
```

### NEW FLOW
```
Sign up → Avatar upload (optional) → Profile page (pre-filled) → User sees value → Edit/create more
                                      ↓
                                  Immediate engagement!
```

## Benefits

1. **Immediate Value**: Users see a complete profile instantly
2. **Learning by Example**: Template shows what's possible
3. **Lower Friction**: No blank canvas paralysis
4. **Shareable**: Users can immediately share their profile URL
5. **Optional Avatar**: Doesn't block flow, but encourages personalization
6. **Discovery**: Users learn features by seeing them in action

## Future Enhancements

- [ ] Add analytics tracking for onboarding completion rates
- [ ] A/B test different template content
- [ ] Add more template options (different themes/styles)
- [ ] Add guided tour overlay pointing to edit buttons
- [ ] Email users who skip avatar with reminder
- [ ] Gamification: badges for completing profile steps

## Analytics to Monitor

- **Signup to Profile View**: % of users who complete signup
- **Avatar Upload Rate**: % who upload vs. skip
- **Template Edit Rate**: % who edit template section
- **Section Creation Rate**: % who create additional sections
- **Profile Share Rate**: % who share profile URL
- **7-Day Retention**: Do users come back?

## Testing

### Manual Testing
1. Sign up with new account
2. Verify avatar dialog appears
3. Upload avatar or skip
4. Verify redirect to profile page
5. Verify template section displays correctly
6. Check all blocks render properly

### Edge Cases
- User with existing sections (shouldn't create duplicate)
- Failed template creation (user still proceeds)
- Failed avatar upload (user can retry)
- Email confirmation required (no session)

## Database Schema

### profiles table
```sql
ALTER TABLE profiles
ADD COLUMN onboarding_completed BOOLEAN DEFAULT FALSE,
ADD COLUMN onboarding_completed_at TIMESTAMPTZ;
```

## API Endpoints

### POST /api/onboarding/setup
Creates template welcome section for new users.

**Authentication**: Required

**Response**:
```json
{
  "success": true,
  "profile_id": "uuid",
  "section_id": "uuid",
  "username": "user123"
}
```

**Error Cases**:
- 401: Unauthorized
- 404: Profile not found
- 500: Section creation failed

## Configuration

### Environment Variables
No new environment variables required. Uses existing:
- Cloudinary config (for avatar upload)
- Supabase config (for database)

### Feature Flags
None currently. To disable onboarding:
1. Comment out template creation in signup flow
2. Revert redirect to `/dashboard` instead of profile

## Rollback Plan

If issues arise:

1. **Immediate**: Comment out `onboardingsetup` API call in signup page
2. **Restore old flow**: Change redirect from profile to dashboard
3. **Database**: Migration is non-breaking (adds optional fields)
4. **Users**: Existing functionality unchanged

## Support

Users can delete the template section like any other section. No special handling needed.

## Related Files

- Profile page: `src/app/(public)/[username]/page.tsx`
- Dashboard: `src/app/(dashboard)/dashboard/page.tsx`
- Section editor: `src/features/sections/components/BlockSectionEditor.tsx`
- Profile hooks: `src/features/profile/hooks/useProfile.ts`
- Section hooks: `src/features/sections/hooks/useSections.ts`
