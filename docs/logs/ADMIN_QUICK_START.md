# Admin System — Quick Start Guide

## 🚀 Get Started in 5 Minutes

### Step 1: Make Yourself Admin (30 seconds)

```sql
-- In Supabase SQL Editor (https://supabase.com/dashboard/project/_/editor)
UPDATE profiles
SET is_admin = TRUE
WHERE username = 'dairance';  -- Replace with your username
```

✅ **Done!** Refresh your app → You'll see a red "ADMIN Reports" link in the navbar.

---

### Step 2: Access Admin Dashboard (10 seconds)

Visit: **`https://your-domain.com/admin/reports`**

Or click the "ADMIN Reports" link in your navbar.

---

### Step 3: Try It Out (2 minutes)

1. **Submit a test report** (use a different account or incognito)
2. **Go to admin dashboard** → See the report
3. **Try actions:**
   - Click "Unpublish" → Hides from gallery
   - Click "Dismiss" → Marks as invalid
   - Click "Mark Reviewed" → Moves to reviewed status

---

## 📧 Optional: Set Up Email Notifications

**Why?** Get notified immediately when reports come in.

### Option 1: Resend (Recommended — 5 minutes)

1. **Sign up:** [resend.com](https://resend.com) (free tier: 3,000 emails/month)

2. **Get API key** from dashboard

3. **Add to `.env.local`:**
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   ADMIN_EMAIL=your-email@gmail.com
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   ```

4. **Install package:**
   ```bash
   npm install resend
   ```

5. **Uncomment code** in `src/app/api/admin/notify/route.ts`:
   ```typescript
   // Find this section and uncomment:
   import { Resend } from 'resend'
   const resend = new Resend(process.env.RESEND_API_KEY)
   await resend.emails.send({
     from: 'Rheirs <notifications@yourdomain.com>',
     to: process.env.ADMIN_EMAIL,
     subject,
     text: body,
   })
   ```

6. **Redeploy** to Vercel

✅ **Done!** You'll now get emails for:
- Every new report submitted
- When a section reaches 10 reports (high priority)

---

### Option 2: Skip Email for Now

Email notifications are optional. Without them:
- ✅ Admin dashboard still works
- ✅ Can check manually at `/admin/reports`
- ✅ Notifications logged to Vercel console
- ⚠️ Won't get real-time alerts

**Good for:** Development, low-traffic sites  
**Upgrade when:** You have >10 reports/week or can't check dashboard daily

---

## 🎯 What You Can Do

### View Reports
- See all reported content
- Filter by status (pending/reviewed/resolved/dismissed)
- View reporter info (username or anonymous IP)
- Quick links to reported sections

### Take Action
- **Unpublish** → Hides from gallery, can republish later
- **Delete** → Permanently removes section (careful!)
- **Dismiss** → Mark as false/invalid report
- **Mark Reviewed** → Indicate you've looked at it

### Monitor
- Report counts by status
- See section details (title, author, published status)
- Add admin notes for record keeping

---

## 📱 Admin Features

### Navbar Badge
- Red "ADMIN Reports" link (desktop + mobile)
- Quick access from anywhere
- Only visible to admins

### Dashboard
- Clean, organized interface
- Status tabs with counts
- One-click actions
- Confirmation dialogs for destructive actions

### Security
- Database-level role checks
- API authentication required
- RLS policies enforced
- All actions logged

---

## 🔒 Security Notes

**Who can be admin?**
- Only profiles with `is_admin = TRUE`
- Set manually via SQL (no self-service)
- Can't be changed from UI (security feature)

**What can admins do?**
- View all reports
- Unpublish/delete any section
- Update report statuses
- Add admin notes

**Audit trail:**
- All admin actions logged to Vercel
- Check logs: `grep "[ADMIN]" logs`

---

## 🆘 Troubleshooting

### Can't see "ADMIN Reports" link?

```sql
-- Check if you're admin:
SELECT username, is_admin FROM profiles WHERE username = 'your-username';

-- If FALSE or NULL, run:
UPDATE profiles SET is_admin = TRUE WHERE username = 'your-username';
```

Then refresh the app.

---

### No reports showing up?

1. Check you're on "Pending" tab (default)
2. Try submitting a test report first
3. Check Supabase dashboard → Reports table

---

### Email notifications not working?

1. **Check environment variables:**
   ```bash
   # In Vercel dashboard → Settings → Environment Variables
   RESEND_API_KEY=...
   ADMIN_EMAIL=...
   ```

2. **Check Vercel logs:**
   ```bash
   # Should see:
   [ADMIN NOTIFICATION]
   To: your-email@gmail.com
   Subject: 🚨 New Report: ...
   ```

3. **Check spam folder**

4. **Verify Resend dashboard:** See if emails were sent

---

## 📊 Monitoring Tips

### Daily (if active)
- Check pending reports count
- Review and action reports within 24 hours

### Weekly
- Review resolved/dismissed reports
- Look for patterns (repeat offenders, spam reporters)

### Monthly
- Check if report volume increasing
- Consider if policies need adjusting

---

## 🎨 Customization

### Change Email Template

Edit `src/app/api/admin/notify/route.ts`:
```typescript
subject = `🚨 New Report: ${section.title}`
body = `Your custom email template here...`
```

### Change Report Threshold

Currently: 10 reports = high-priority email

To change, edit `src/app/api/reports/route.ts`:
```typescript
if (reportCount >= 10) {  // Change this number
  // Send high-priority notification
}
```

### Add More Admin Routes

Create new files in `src/app/(protected)/admin/`:
- `users/page.tsx` → User management
- `analytics/page.tsx` → Stats dashboard
- `settings/page.tsx` → Admin settings

---

## 📚 Full Documentation

For detailed info, see:
- **`docs/ADMIN_SYSTEM.md`** — Complete guide
- **`db/migrations/012_add_admin_role.sql`** — Database schema
- **`src/shared/lib/admin.ts`** — Utility functions

---

## ✅ Checklist

Before going live:

- [ ] Made yourself admin via SQL
- [ ] Tested admin dashboard access
- [ ] Tried unpublish/dismiss actions
- [ ] Set up email notifications (recommended)
- [ ] Added `ADMIN_EMAIL` to environment variables
- [ ] Tested receiving email for new report
- [ ] Documented admin procedures for team

---

## 🎉 You're Ready!

Admin system is fully functional. Start receiving reports and moderate content with confidence.

**Time to set up:** 5 minutes (without email) or 10 minutes (with email)  
**Difficulty:** Easy — just SQL + environment variables

**Have questions?** Check `docs/ADMIN_SYSTEM.md` for detailed docs!
