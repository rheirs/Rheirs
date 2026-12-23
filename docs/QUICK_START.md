# 🚀 Rheirs Quick Start

Get Rheirs running locally in 5 minutes.

---

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Supabase account (free tier)
- Cloudinary account (free tier)

---

## 1. Clone & Install

```bash
git clone <your-repo-url>
cd Rheirs
npm install

# Optional but recommended: Install profanity filter
npm install leo-profanity
```

---

## 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env.local

# Edit .env.local with your credentials
```

Get your credentials:
- **Supabase:** https://supabase.com/dashboard/project/_/settings/api
- **Cloudinary:** https://cloudinary.com/console

---

## 3. Database Setup

1. Go to Supabase SQL Editor
2. Run migrations in order:
   - `db/migrations/001_block_based_sections.sql`
   - `db/migrations/002-007_gallery_discovery_combined.sql`
   - Continue through `019_reserved_usernames.sql`

See `db/migrations/README.md` for detailed instructions.

---

## 4. Cloudinary Setup

1. Create upload preset:
   - Go to Cloudinary Console → Settings → Upload
   - Create new preset: `roomlet_uploads`
   - Set mode to "Unsigned"
   - Save

2. Copy the preset name to `.env.local`:
   ```
   NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET="roomlet_uploads"
   ```

---

## 5. Run Development Server

```bash
npm run dev
```

Open http://localhost:3000 🎉

---

## 6. Test Signup

1. Visit http://localhost:3000
2. Click "Sign Up"
3. Create test account
4. Set up your profile
5. Create your first section!

---

## Troubleshooting

### Can't connect to Supabase
- Check `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check `NEXT_PUBLIC_SUPABASE_ANON_KEY` is correct
- Make sure Supabase project isn't paused

### Image uploads failing
- Check Cloudinary credentials are correct
- Verify upload preset exists and is "unsigned"
- Check browser console for errors

### Database errors
- Make sure all migrations ran successfully
- Check Supabase logs for SQL errors
- Verify RLS policies are enabled

### Username validation not working
- Install leo-profanity: `npm install leo-profanity`
- Check browser console for warnings
- System works without it, but profanity filtering will be disabled

---

## What's Next?

### Development
- [ ] Read `docs/guides/dashboard-editor.md`
- [ ] Explore `docs/blocks/` for block system docs
- [ ] Check `docs/SECURITY_CHECKLIST.md` before deploying

### Deployment
- [ ] Follow `LAUNCH_CHECKLIST.md`
- [ ] Set up error monitoring (see `docs/MONITORING_SETUP.md`)
- [ ] Configure production domain

### Optional Setup
- [ ] Install Sentry for error tracking
- [ ] Set up uptime monitoring
- [ ] Configure email service (for admin notifications)

---

## Common Commands

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run linter

# Dependencies
npm install          # Install all dependencies
npm install <pkg>    # Add new package
npm update           # Update packages
```

---

## File Structure

```
Rheirs/
├── src/
│   ├── app/              # Next.js pages
│   ├── features/         # Feature modules
│   └── shared/           # Shared utilities
├── db/
│   └── migrations/       # SQL migrations
├── docs/                 # Documentation
└── public/               # Static files
```

---

## Getting Help

- **Documentation:** Check `docs/` folder
- **Migrations:** See `db/migrations/README.md`
- **Security:** See `SECURITY_CHECKLIST.md`
- **Launch:** See `LAUNCH_CHECKLIST.md`
- **Issues:** Create GitHub issue

---

## Features to Test

Once setup is complete, test these features:

- [ ] Sign up / Log in
- [ ] Edit profile (avatar, banner, bio)
- [ ] Create a section
- [ ] Add different block types
- [ ] Upload images
- [ ] Publish section
- [ ] View published section
- [ ] Browse gallery
- [ ] Search by tags
- [ ] Report content (test moderation)
- [ ] Admin panel (if you have admin role)

---

## Pro Tips

### Development
- Use browser DevTools to test responsive design
- Check console for any errors or warnings
- Use incognito mode to test as anonymous user

### Database
- Always backup before running new migrations
- Test migrations on local database first
- Keep Supabase logs open to catch errors

### Performance
- Images auto-optimize via Cloudinary
- GIFs preserve animation (no conversion)
- Rate limiting protects against abuse

---

**Ready to launch?** Follow `LAUNCH_CHECKLIST.md` 🚀

