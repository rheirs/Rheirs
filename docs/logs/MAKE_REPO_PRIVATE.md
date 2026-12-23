# How to Make GitHub Repo Private

## Step-by-Step

### 1. On GitHub.com

1. Go to: https://github.com/yourusername/rheirs
2. Click **Settings** (tab at top)
3. Scroll to **Danger Zone** (bottom of page)
4. Click **Change visibility**
5. Select **Make private**
6. Type repo name to confirm
7. Click **I understand, make this repository private**

### 2. Verify Vercel Still Works

After making private:

1. Go to: https://vercel.com/dashboard
2. Find your Rheirs project
3. Click **Settings** → **Git**
4. Should still show: "Connected to GitHub"
5. Make a small change locally
6. Push to test:
   ```bash
   git add .
   git commit -m "test: verify private repo deploy"
   git push origin main
   ```
7. Check Vercel dashboard - deployment should trigger

### 3. If Vercel Loses Connection

If you see "Repository not found":

1. Go to Vercel project → Settings → Git
2. Click **Disconnect**
3. Click **Connect Git Repository**
4. Authorize Vercel GitHub App again
5. Select your private repo
6. Click **Connect**

Should work immediately.

## What Changes After Private

### ✅ Still Works
- Auto deployments (git push)
- Preview deployments (PRs)
- Environment variables
- Build logs
- Custom domains
- Analytics

### ❌ No Longer Available
- Public GitHub badge (stars/forks)
- Public code viewing
- Search engines indexing your code
- Contributors (unless you invite them)

## Inviting Team Members (Optional)

If you want someone to access private repo:

1. Go to repo Settings → Collaborators
2. Click **Add people**
3. Enter their GitHub username
4. Choose permission level:
   - **Read**: View only
   - **Write**: Can push code
   - **Admin**: Full control

## Cost

**GitHub:**
- Free tier: Unlimited private repos ✅
- No extra cost

**Vercel:**
- Free tier: Works with private repos ✅
- No extra cost

**Total cost to make private: $0**

## Reverting to Public

If you change your mind:

1. Settings → Danger Zone
2. Change visibility → Make public
3. Confirm

All history preserved.

---

**Decision Time:** Make private now or stay public?
