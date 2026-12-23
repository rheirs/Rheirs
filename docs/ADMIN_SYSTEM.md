# Admin System — Complete Guide

## Overview

Complete admin moderation system for Rheirs with:
- ✅ Admin-only reports dashboard
- ✅ Unpublish/delete section controls
- ✅ Report status management (pending/reviewed/resolved/dismissed)
- ✅ Email notifications (ready to integrate)
- ✅ Admin badge in navbar
- ✅ Secure role-based access control

---

## Quick Start

### 1. Make Someone Admin

```sql
-- In Supabase SQL Editor:
UPDATE profiles
SET is_admin = TRUE
WHERE username = 'dairance';  -- Replace with your username
```

### 2. Access Admin Dashboard

Once you're an admin, you'll see a red "ADMIN Reports" link in the navbar.

**URL:** `https://your-domain.com/admin/reports`

### 3. Manage Reports

- View all reported content
- Filter by status (pending/reviewed/resolved/dismissed)
- Unpublish or delete sections
- Add admin notes
- Dismiss false reports

---

## Features

### 1. Reports Dashboard

**Location:** `/admin/reports`

**Features:**
- View all reports filtered by status
- See report counts by status
- View section details (title, author, published status)
- See reporter information (username or anonymous IP)
- Quick access to reported content

**Status Types:**
- **Pending:** New reports awaiting review
- **Reviewed:** Reports that have been looked at but no action taken yet
- **Resolved:** Reports that resulted in action (unpublish/delete)
- **Dismissed:** False reports or content that doesn't violate rules

---

### 2. Admin Actions

**Available actions on reported content:**

#### Unpublish Section
- Hides section from gallery
- Section remains in creator's dashboard
- Can be republished later
- **Use for:** Temporary violations, borderline content, pending investigation

#### Delete Section
- Permanently removes section
- Cannot be undone
- **Use for:** Severe violations, illegal content, repeated offenses

#### Mark Reviewed
- Moves to "reviewed" status
- Indicates you've looked at it
- No action taken on content
- **Use for:** When you need more time to decide

#### Dismiss
- Marks report as invalid
- Moves to "dismissed" status
- No action taken on content
- **Use for:** False reports, mistaken reports, content that doesn't violate rules

---

### 3. Email Notifications

**Automatic notifications sent when:**
- New report submitted (every report)
- Section reaches 10 reports (high-priority alert)

**Email content includes:**
- Section title and author
- Report reason
- Reporter username (if logged in)
- Direct links to section and admin dashboard

**Setup Required:** See [Email Integration](#email-integration-setup) below

---

### 4. Admin Badge

Admins see a red "ADMIN Reports" link in the navbar:
- Desktop: Next to Dashboard link
- Mobile: In hamburger menu
- Badge includes red "ADMIN" label for visibility

---

## API Endpoints

### Get Reports (Admin Only)

```http
GET /api/admin/reports?status=pending
```

**Query params:**
- `status` (optional): pending | reviewed | resolved | dismissed

**Response:**
```json
{
  "reports": [
    {
      "id": "uuid",
      "section_id": "uuid",
      "reason": "spam",
      "status": "pending",
      "created_at": "2026-07-25T12:00:00Z",
      "reporter_ip": "123.456.789.0",
      "sections": {
        "id": "uuid",
        "title": "Section Title",
        "published": true,
        "profiles": {
          "username": "creator",
          "display_name": "Creator Name"
        }
      },
      "reporter": {
        "username": "reporter",
        "display_name": "Reporter Name"
      }
    }
  ],
  "counts": {
    "pending": 5,
    "reviewed": 2,
    "resolved": 10,
    "dismissed": 3
  }
}
```

---

### Update Report Status

```http
PATCH /api/admin/reports/:id
Content-Type: application/json

{
  "status": "resolved",
  "admin_notes": "Section unpublished due to spam"
}
```

**Body:**
- `status` (required): pending | reviewed | resolved | dismissed
- `admin_notes` (optional): Admin notes about the report

---

### Unpublish/Publish Section

```http
PATCH /api/admin/sections/:id
Content-Type: application/json

{
  "action": "unpublish"  // or "publish"
}
```

---

### Delete Section

```http
DELETE /api/admin/sections/:id
```

**Warning:** This permanently deletes the section. Cannot be undone.

---

## Email Integration Setup

### Option 1: Resend (Recommended)

**Why:** Generous free tier (3,000 emails/month), simple API, good deliverability

**Setup:**

1. Sign up at [resend.com](https://resend.com)
2. Get API key from dashboard
3. Add to `.env.local`:
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   ADMIN_EMAIL=your-email@gmail.com
   NEXT_PUBLIC_SITE_URL=https://your-domain.com
   ```
4. Install package:
   ```bash
   npm install resend
   ```
5. Uncomment Resend code in `src/app/api/admin/notify/route.ts`:
   ```typescript
   import { Resend } from 'resend'
   const resend = new Resend(process.env.RESEND_API_KEY)
   await resend.emails.send({
     from: 'Rheirs <notifications@yourdomain.com>',
     to: process.env.ADMIN_EMAIL,
     subject,
     text: body,
   })
   ```

**Cost:** Free for 3,000 emails/month, then $20/mo for 50,000

---

### Option 2: SendGrid

**Why:** Industry standard, reliable

**Setup:**

1. Sign up at [sendgrid.com](https://sendgrid.com)
2. Get API key
3. Add to `.env.local`:
   ```env
   SENDGRID_API_KEY=SG.xxxxxxxxxxxxx
   ADMIN_EMAIL=your-email@gmail.com
   ```
4. Install package:
   ```bash
   npm install @sendgrid/mail
   ```
5. Add code in `notify/route.ts`:
   ```typescript
   import sgMail from '@sendgrid/mail'
   sgMail.setApiKey(process.env.SENDGRID_API_KEY!)
   await sgMail.send({
     to: process.env.ADMIN_EMAIL,
     from: 'notifications@yourdomain.com',
     subject,
     text: body,
   })
   ```

**Cost:** Free for 100 emails/day, then $20/mo for 100,000

---

### Option 3: Supabase Edge Function

**Why:** No external service needed, integrated with Supabase

**Setup:**

1. Create edge function in Supabase dashboard
2. Use Supabase's email capabilities
3. Call from notify endpoint

**Cost:** Free within Supabase limits

---

### Option 4: Console Logging (Current)

**For development only:**
- Notifications are logged to console
- Check Vercel logs to see notifications
- Not suitable for production (you'll miss reports!)

**Current behavior:**
```
[ADMIN NOTIFICATION]
To: admin@rheirs.app
Subject: 🚨 New Report: Section Title
Body: ... report details ...
```

---

## Security

### Role-Based Access Control

**Database level:**
- `is_admin` column in profiles table
- RLS policies restrict admin routes
- SQL function `is_user_admin(user_id)` for checks

**API level:**
- All admin endpoints check `is_admin === TRUE`
- Returns 403 if not admin
- Returns 401 if not authenticated

**Frontend level:**
- Admin dashboard redirects non-admins to home
- Admin navbar link only shows for admins
- Uses Supabase RLS for additional security

---

### Admin Action Logging

All admin actions are logged:
```
[ADMIN] Section deleted: section-uuid by admin user admin-uuid
```

Check Vercel logs to audit admin actions.

---

## Testing

### 1. Test Admin Access

```bash
# Make yourself admin
# In Supabase SQL Editor:
UPDATE profiles SET is_admin = TRUE WHERE username = 'your-username';

# Refresh your app → Should see ADMIN Reports in navbar
```

---

### 2. Test Reports Dashboard

1. Submit a test report on any section
2. Go to `/admin/reports`
3. Should see the report listed
4. Try filtering by status (pending/reviewed/etc.)

---

### 3. Test Unpublish

1. Click "Unpublish" on a reported section
2. Confirm action
3. Section should disappear from gallery
4. Report should move to "resolved" status

---

### 4. Test Delete

1. Click "Delete Section" on a test section
2. Confirm action (requires double confirmation)
3. Section should be permanently removed
4. Report should move to "resolved" status

---

### 5. Test Email Notifications

If you've set up email integration:

1. Submit a new report
2. Check your admin email
3. Should receive notification within 1 minute

If emails aren't arriving:
- Check spam folder
- Verify `ADMIN_EMAIL` in `.env.local`
- Check Resend/SendGrid dashboard for errors
- Look at Vercel function logs

---

## Workflow Examples

### Example 1: Spam Content

**Report received:** Section is spam advertising

**Action:**
1. Review section at provided link
2. Confirm it's spam
3. Click "Delete Section" (spam = permanent delete)
4. Report automatically marked "resolved"

---

### Example 2: Borderline Content

**Report received:** Section may violate guidelines but unclear

**Action:**
1. Review section
2. Click "Mark Reviewed" (give yourself time to decide)
3. Consult with team if needed
4. Later: Either "Unpublish" or "Dismiss"

---

### Example 3: False Report

**Report received:** Report seems invalid

**Action:**
1. Review section
2. Confirm content is fine
3. Click "Dismiss"
4. Report moves to "dismissed" status

---

### Example 4: Repeat Offender

**Report received:** User has multiple violations

**Action:**
1. Review all their sections
2. Unpublish problematic ones
3. If severe: Delete section
4. Consider banning user (future feature)

---

## High Report Count Alerts

When a section reaches **10 reports**, you'll receive a high-priority email:

**Subject:** ⚠️ High Report Count: [Section Title] (10 reports)

**This means:**
- Multiple users have flagged this content
- Likely a legitimate issue
- Requires immediate review
- May need unpublishing

**Action:**
1. Check email notification
2. Review section immediately
3. Take appropriate action
4. Consider if auto-unpublish threshold should be lower

---

## Monitoring

### Daily Checks

**Check Vercel logs for:**
```
[ADMIN NOTIFICATION]
[ADMIN] Section deleted: ...
Failed to send admin notification: ...
```

**Check admin dashboard:**
- Pending reports count (should be < 5)
- Unusual spike in reports (indicator of attack or issue)

### Weekly Review

**Check resolved reports:**
- Were actions appropriate?
- Any patterns emerging?
- Any repeat reporters (spam reporters)?

**Check dismissed reports:**
- Were dismissals correct?
- Any false positives?

---

## Future Enhancements

### Potential additions (not implemented):

1. **Ban User**
   - Prevent user from creating sections
   - Hide all their content
   - Add to blocklist

2. **Bulk Actions**
   - Select multiple reports
   - Apply action to all

3. **Report History**
   - See all reports by user
   - See all reports on user's content

4. **Auto-Unpublish**
   - Automatically unpublish after X reports
   - Currently disabled (manual review required)

5. **Admin Dashboard Stats**
   - Total reports this week/month
   - Most reported sections
   - Most active reporters

6. **Appeal System**
   - Let users appeal unpublished content
   - Admin reviews appeal
   - Republish if appropriate

---

## Troubleshooting

### "Admin access required" error

**Problem:** Can't access admin dashboard

**Solution:**
```sql
-- Verify you're admin:
SELECT username, is_admin FROM profiles WHERE username = 'your-username';

-- If is_admin is FALSE or NULL:
UPDATE profiles SET is_admin = TRUE WHERE username = 'your-username';
```

---

### Reports not showing up

**Problem:** No reports visible in dashboard

**Solution:**
1. Check filter (try "All" status)
2. Verify reports exist:
   ```sql
   SELECT * FROM reports ORDER BY created_at DESC LIMIT 10;
   ```
3. Check RLS policies are correct (see migration 012)

---

### Email notifications not working

**Problem:** Not receiving report emails

**Solution:**
1. Check console logs in Vercel:
   - Should see `[ADMIN NOTIFICATION]` logs
2. Verify environment variables set:
   - `ADMIN_EMAIL`
   - `RESEND_API_KEY` (or SendGrid key)
3. Check spam folder
4. Verify email service dashboard (Resend/SendGrid) for errors
5. Test with:
   ```bash
   curl -X POST /api/admin/notify \
     -H "Content-Type: application/json" \
     -d '{"type":"new_report","section_id":"test"}'
   ```

---

### Can't delete section

**Problem:** Delete action fails

**Solution:**
1. Check Vercel logs for error details
2. Verify section exists
3. Verify you're logged in as admin
4. Check RLS policies allow admin deletes

---

## SQL Queries for Admins

### Find sections with most reports

```sql
SELECT 
  s.id,
  s.title,
  p.username,
  COUNT(r.id) as report_count
FROM sections s
JOIN profiles p ON p.id = s.profile_id
JOIN reports r ON r.section_id = s.id
WHERE r.status = 'pending'
GROUP BY s.id, s.title, p.username
ORDER BY report_count DESC
LIMIT 10;
```

---

### Find most active reporters

```sql
SELECT 
  p.username,
  COUNT(r.id) as reports_submitted
FROM reports r
LEFT JOIN profiles p ON p.user_id = r.reporter_user_id
GROUP BY p.username
ORDER BY reports_submitted DESC
LIMIT 10;
```

---

### See recent admin actions

Check Vercel logs for:
```
grep "[ADMIN]" logs.txt
```

---

## Summary

**What you have:**
- ✅ Complete admin reports dashboard
- ✅ Unpublish/delete section controls
- ✅ Report status management
- ✅ Admin badge in navbar
- ✅ Secure role-based access
- ✅ Email notification framework (ready to integrate)

**What you need to do:**
1. Run SQL to make yourself admin
2. Choose email service (Resend recommended)
3. Add API keys to environment variables
4. Uncomment email code in `notify/route.ts`
5. Test the workflow

**Time to set up:** 15-30 minutes (including email service)

---

**Questions?** Check the code comments or ping for help!
