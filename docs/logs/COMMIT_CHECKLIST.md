# ✅ Commit Checklist - Block System Implementation

## Quick Steps (Copy & Paste)

### 1️⃣ Open Terminal in Project Folder
```bash
cd "d:\Studio Projects\Rheirs"
```

### 2️⃣ Check What Changed
```bash
git status
```

### 3️⃣ Stage Only Code Files (Not Docs)
```bash
# Add TypeScript files
git add src/shared/lib/types.ts
git add src/shared/lib/migration.ts

# Add block components
git add src/features/sections/components/blocks/TextBlock.tsx
git add src/features/sections/components/blocks/ImageBlock.tsx
git add src/features/sections/components/blocks/GalleryBlock.tsx
git add src/features/sections/components/blocks/CarouselBlock.tsx
git add src/features/sections/components/blocks/QuoteBlock.tsx
git add src/features/sections/components/blocks/DividerBlock.tsx
git add src/features/sections/components/blocks/LinksBlock.tsx
git add src/features/sections/components/blocks/index.ts

# Add main section component
git add src/features/sections/components/BlockSection.tsx

# Add updated profile card
git add src/features/profile/components/ProfileCard.tsx

# Add updated page
git add "src/app/(public)/[username]/page.tsx"

# Add database migration
git add db/migrations/001_block_based_sections.sql

# Add .gitignore
git add .gitignore
```

**OR simpler - add entire folders:**
```bash
git add src/shared/lib/types.ts
git add src/shared/lib/migration.ts
git add src/features/sections/components/blocks/
git add src/features/sections/components/BlockSection.tsx
git add src/features/profile/components/ProfileCard.tsx
git add "src/app/(public)/[username]/page.tsx"
git add db/migrations/
git add .gitignore
```

### 4️⃣ Verify Staged Files
```bash
git status
```
You should see files in green (staged), docs in red (not staged). That's perfect!

### 5️⃣ Commit
```bash
git commit -m "feat: implement block-based section system

- Add flexible block system with 7 block types
- Support text, image, gallery, carousel, quote, divider, links
- Add inline hyperlink support in text blocks
- Maintain backward compatibility with legacy sections
- Add migration utilities and SQL script"
```

### 6️⃣ Push to GitHub
```bash
git push
```

If it asks for upstream, use:
```bash
git push -u origin main
```

---

## ✅ Done!

Your code is now on GitHub! 🎉

Docs remain local (as you wanted).

---

## 🔍 Verify on GitHub

1. Go to your GitHub repository
2. Refresh the page
3. You should see your new commit at the top
4. Click on the commit to see changes

---

## ⚠️ If You Get Errors

### "Please configure your identity"
```bash
git config --global user.email "your-email@example.com"
git config --global user.name "Your Name"
```
Then try committing again.

### "Authentication failed"
You might need to use a Personal Access Token instead of password.
See: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token

### "Rejected - non-fast-forward"
Someone else pushed changes. Pull first:
```bash
git pull
git push
```

---

## 📋 What Gets Committed vs Ignored

### ✅ Being Committed (Code)
- `src/**/*.ts` and `src/**/*.tsx` - All TypeScript code
- `db/migrations/*.sql` - Database migrations
- `.gitignore` - Updated ignore rules

### ❌ Staying Local (Docs)
- `*.md` files - All markdown documentation
- `docs/**/*` - Everything in docs folder
- This is what you wanted! ✓

---

## 🎯 Quick Reference

```bash
# See changes
git status

# Add files
git add <filename>

# Commit
git commit -m "message"

# Push
git push

# Undo staging
git reset HEAD <filename>

# Discard changes
git checkout -- <filename>
```

---

## 💡 Pro Tip

You can commit docs later when ready:
```bash
# When you're ready to commit docs
git add docs/
git add README.md
git add CONTRIBUTING.md
git commit -m "docs: add block system documentation"
git push
```
