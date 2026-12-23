# Tags System - Quick Start Guide

## What's New?

A Pinterest-style tagging and discovery system that helps users find content through tags. No AI costs, fully functional, ready for SEO when you have enough content.

## For Users

### Publishing with Tags
1. Click **"Publish to Gallery"** on any section
2. Select a category (required)
3. **NEW**: See suggested tags based on your content
4. Add/remove tags (max 8)
5. Publish!

### Discovering Content
- Visit `/discover` to browse all tags
- Click any tag to see matching content
- Sort by Popular or Recent
- Explore related tags

## For Developers

### Installation

**1. Run the Database Migration**
```bash
# In Supabase SQL Editor, run:
db/migrations/013_tags_system.sql
```

**2. That's it!**
The feature is fully integrated into the existing UI.

### Key Features

✅ **Automatic Tag Suggestions**
- Analyzes block types (gallery → "Photography")
- Keyword detection (mentions "anime" → "Anime" tag)
- Structure analysis (simple → "Minimalist")

✅ **Discovery Pages**
- `/discover` - Browse all tags
- `/discover/[tag]` - SEO-optimized tag pages

✅ **API Routes**
- `GET /api/tags` - List/search tags
- `POST /api/sections/[id]/tags` - Add tags
- `DELETE /api/sections/[id]/tags` - Remove tags

✅ **Components**
- `<TagInput />` - Reusable tag input with suggestions
- `<PublishDialog />` - Now includes tag selection

### How Tag Suggestions Work

```typescript
// Analyzes section content
const suggestions = suggestTags(section)

// Returns tags like:
// - "Gallery" (if has gallery blocks)
// - "Music" (if has audio blocks)  
// - "Anime" (if text mentions anime)
// - "Minimalist" (if ≤3 blocks)
```

**No AI API required!** Pure rule-based analysis.

### SEO Benefits

Each tag creates an automatic landing page:

```
URL: /discover/anime-profiles
Title: Anime Profiles - Discover Community Creations | Rheirs
Description: Browse Anime Profiles created by the community...
```

This is how Pinterest gets millions of Google visitors!

### Database Structure

**Simple schema:**
```
tags (id, name, slug, usage_count)
section_tags (section_id, tag_id)
```

**Automatic features:**
- Usage count updates via triggers
- Tag creation on-demand
- Efficient indexes for queries

## Testing the Feature

### Manual Test Checklist

1. **Create a section** with some content
2. **Click "Publish to Gallery"**
3. **Verify** tag suggestions appear
4. **Add/remove** some tags
5. **Publish** the section
6. **Visit** `/discover` to see your tags
7. **Click a tag** to see the discovery page
8. **Verify** your section appears

### Quick Test Sections

**Photography Test:**
- Add 3+ image/gallery blocks
- Should suggest: "Photography", "Gallery"

**Music Test:**
- Add audio blocks
- Should suggest: "Music"

**Anime Test:**
- Add text mentioning "anime" or "manga"
- Should suggest: "Anime"

## What's Next?

### Immediate Opportunities
- Add tag display to section pages
- Add tag filtering to `/gallery`
- Show trending tags on homepage

### Future Enhancements (Optional)
- **Phase 2**: Cloudinary auto-tagging (analyze uploaded images)
- **Phase 3**: GPT tag enhancement (better quality, ~$0.0001/section)
- **Phase 4**: Full programmatic SEO (sitemaps, combinations)

## Key Metrics to Track

- Most popular tags
- Sections with vs without tags
- Discovery page traffic
- Tag → section click-through rate

## Common Use Cases

### User Creates Gaming Profile
1. Adds screenshots and descriptions
2. System suggests: "Gaming", "Gallery", "Showcase"
3. User adds: "Minecraft", "Builds"
4. Published to `/discover/minecraft`

### User Searches for Inspiration
1. Visits `/discover`
2. Sees trending: "Anime", "Minimalist", "Photography"
3. Clicks "Anime"
4. Discovers dozens of anime-themed profiles
5. Clicks related tag "Aesthetic"

### Pinterest-Style Discovery Loop
1. User lands from Google on `/discover/cyberpunk`
2. Finds cool profiles
3. Sees related tag "Dark Theme"
4. Explores more content
5. Creates their own and tags it
6. Continues the cycle

## Performance Notes

- **Rule-based suggestions**: ~1-2ms (instant)
- **Tag creation**: Auto-deduplicated via slug
- **Discovery queries**: Indexed for speed
- **No external API calls**: $0 cost

## Troubleshooting

**Tags not showing?**
- Check section is published
- Verify migration ran successfully
- Check browser console for errors

**Suggestions not appearing?**
- Ensure section has content (blocks with text/images)
- Check `tagSuggestions.ts` logic
- Try adding obvious keywords

**Discovery page 404?**
- Verify tag slug is URL-friendly
- Check database has the tag
- Try `/discover` first to see all tags

## Files to Review

### Core Logic
- `src/shared/lib/tagSuggestions.ts` - Tag suggestion engine
- `src/shared/components/TagInput.tsx` - Tag input UI

### API Routes  
- `src/app/api/tags/` - Tag APIs
- `src/app/api/sections/[id]/tags/` - Section tag management

### Pages
- `src/app/(public)/discover/page.tsx` - Main discovery
- `src/app/(public)/discover/[tag]/page.tsx` - Tag-specific pages

### Integration
- `src/features/sections/components/PublishDialog.tsx` - Publishing flow

## Questions?

Check the full documentation: `docs/features/TAGS_AND_DISCOVERY.md`

---

**Built with inspiration from Pinterest's growth strategy** 🚀

The difference: Pinterest had millions of users tagging content. You're starting smart with automatic suggestions and discoverable pages from day one.
