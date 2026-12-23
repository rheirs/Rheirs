# Tags & Discovery System

## Overview

A Pinterest-inspired programmatic SEO system that helps users discover content through tags. The system automatically suggests relevant tags, enables content discovery, and creates SEO-optimized landing pages.

## Architecture

### Phase 1: Manual Tagging + Rule-Based Suggestions (Current)
- Users can add tags to their published sections
- Rule-based AI suggests tags based on content analysis
- No external AI APIs required (cost: $0)
- Foundation for future programmatic SEO

### Future Phases
- **Phase 2**: Cloudinary auto-tagging for images
- **Phase 3**: Optional GPT enhancement for better quality
- **Phase 4**: Full programmatic SEO with sitemap generation

## Database Schema

### Tables

#### `tags`
```sql
- id: UUID (primary key)
- name: TEXT (unique) - Display name
- slug: TEXT (unique) - URL-friendly version
- description: TEXT - Optional description
- usage_count: INTEGER - Total times used
- created_at: TIMESTAMPTZ
- updated_at: TIMESTAMPTZ
```

#### `section_tags`
```sql
- section_id: UUID (FK to sections)
- tag_id: UUID (FK to tags)
- created_at: TIMESTAMPTZ
- PRIMARY KEY (section_id, tag_id)
```

### Views

#### `sections_with_tags`
Joins sections with their tags for easy querying.

#### `tags_with_counts`
Tags with both usage_count and published_section_count.

### Functions

- `get_or_create_tag(tag_name)` - Get or create tag by name
- `add_tag_to_section(section_uuid, tag_name)` - Add tag to section
- `remove_tag_from_section(section_uuid, tag_uuid)` - Remove tag
- `get_popular_tags(limit_count)` - Get popular tags
- `search_tags(search_query, limit_count)` - Search tags

## Tag Suggestion System

### Rule-Based Analysis

The system analyzes sections to suggest relevant tags:

#### 1. Block Type Analysis
- **Gallery/Carousel blocks** → Suggests "Gallery", "Photography"
- **Audio blocks** → Suggests "Music"
- **Many text blocks** → Suggests "Writing"
- **Quote blocks** → Suggests "Aesthetic"

#### 2. Text Content Analysis
Keyword matching for common themes:
- Anime, Gaming, Travel, Art, Tech, Design, etc.
- Uses case-insensitive keyword detection
- Confidence levels: high, medium, low

#### 3. Structure Analysis
- **Simple sections** (≤3 blocks) → "Minimalist"
- **Rich sections** (≥8 blocks) → "Showcase"
- **Has links block** → "Collection"

### Pre-seeded Tags

20 starter tags are included:
- Content: Portfolio, Gallery, Collection, Showcase, Personal
- Themes: Anime, Gaming, Music, Art, Photography, Travel, Tech, Design
- Styles: Minimalist, Dark Theme, Colorful, Aesthetic, Retro, Cyberpunk

## Components

### `TagInput`
Location: `src/shared/components/TagInput.tsx`

A reusable tag input component with:
- Autocomplete dropdown
- Suggested tags (from analysis)
- Popular tags
- Visual tag chips
- Keyboard shortcuts (Enter to add, Backspace to remove)

```tsx
<TagInput
  selectedTags={tags}
  onTagsChange={setTags}
  suggestions={suggestedTags}
  popularTags={POPULAR_TAGS}
  maxTags={8}
/>
```

### `PublishDialog` (Enhanced)
Now includes tag selection during publishing:
1. Select category (required)
2. Add tags (optional, with suggestions)
3. Publish

## API Routes

### `GET /api/tags`
Get all tags or search tags
- Query params: `?q=search&limit=20`
- Returns popular tags by default

### `GET /api/tags/popular`
Get popular tags with section counts

### `POST /api/sections/[id]/tags`
Add tags to a section
- Body: `{ tags: string[] }`
- Requires section ownership

### `DELETE /api/sections/[id]/tags`
Remove tag from section
- Body: `{ tagId: string }`
- Requires section ownership

## Discovery Pages

### `/discover`
Main discovery landing page showing:
- Trending tags (≥10 uses)
- Popular tags (3-9 uses)
- Emerging tags (1-2 uses)

### `/discover/[tag]`
Tag-specific landing page with:
- SEO-optimized metadata
- Sort by: Popular or Recent
- Grid of matching sections
- Related tags sidebar

**SEO Metadata Example:**
```
Title: Anime Profiles - Discover Community Creations | Rheirs
Description: Browse Anime profiles, galleries, and collections created 
             by the Rheirs community. Get inspired and create your own.
```

## User Flow

### Publishing a Section
1. Click "Publish to Gallery"
2. Select category (required)
3. Review suggested tags (auto-populated)
4. Add/remove tags as desired
5. Publish

### Discovering Content
1. Visit `/discover` or `/gallery`
2. Browse tags
3. Click a tag to see all matching content
4. Sort by Popular or Recent

### Using Tags for Discovery
- Tags appear on published sections
- Click any tag to discover similar content
- Related tags suggest exploration paths

## Performance Optimizations

### Indexes
- `idx_tags_slug` - Fast slug lookups
- `idx_tags_usage` - Sorted by popularity
- `idx_section_tags_tag` - Fast tag → sections queries
- `idx_sections_published_views` - Popular sections

### Automatic Counting
- `usage_count` updated via trigger
- No manual counting needed
- Efficient aggregation queries

## Security

### Row Level Security (RLS)
- Public can view tags on published sections
- Users can only edit tags on their own sections
- Tag creation is open (user-generated)

### Permissions
```sql
SELECT - anon, authenticated
INSERT - authenticated (via RLS)
DELETE - authenticated (via RLS)
```

## Future Enhancements

### Phase 2: Image Analysis
```typescript
// Cloudinary auto-tagging (already in stack!)
const result = await cloudinary.uploader.upload(image, {
  categorization: "google_tagging",
  auto_tagging: 0.6
});
// Returns: ['sunset', 'ocean', 'beach', 'nature']
```

### Phase 3: AI Enhancement
```typescript
// Optional GPT-based tag suggestions
const tags = await analyzeWithGPT(section)
// Cost: ~$0.0001 per section
// Only for difficult-to-categorize content
```

### Phase 4: Programmatic SEO
- Generate sitemap with all tag pages
- Create category + tag combination pages
- Dynamic Open Graph images
- Structured data markup

### Advanced Discovery Features
- Tag combinations: `/discover/anime+minimalist`
- Trending tags over time
- User-specific tag recommendations
- Tag following/subscriptions

## Analytics Opportunities

Track and display:
- Most popular tags
- Fastest-growing tags
- Tag usage trends
- Tag combinations
- User engagement by tag

## Migration Guide

### Running the Migration

1. Run the migration in Supabase SQL Editor:
```bash
# Copy contents of db/migrations/013_tags_system.sql
# Paste in Supabase SQL Editor and execute
```

2. Verify tables were created:
```sql
SELECT * FROM tags LIMIT 10;
SELECT * FROM tags_with_counts;
```

3. Test tag creation:
```sql
SELECT get_or_create_tag('Test Tag');
```

### Integrating with Existing Sections

Tags are optional and backward-compatible:
- Existing sections work without tags
- Users can add tags when publishing
- Tags can be added/removed anytime

## Best Practices

### Tag Creation
- Use Title Case for display names
- Keep tags broad and discoverable
- Avoid overly specific tags
- Max 8 tags per section

### Tag Suggestions
- Show 3-5 suggestions initially
- Pre-select high-confidence tags
- Allow users to customize
- Show popular alternatives

### Discovery UX
- Always show related tags
- Provide multiple exploration paths
- Sort options (popular, recent)
- Clear empty states

## Testing

### Manual Testing
1. Create a section with various block types
2. Publish and verify tag suggestions
3. Add custom tags
4. Visit `/discover` and `/discover/[tag]`
5. Test tag search and filtering

### Test Cases
- [ ] Tag suggestions appear in publish dialog
- [ ] Tags can be added/removed
- [ ] Tags appear on section page
- [ ] Tag discovery page shows correct sections
- [ ] Search finds relevant tags
- [ ] Related tags are relevant
- [ ] Empty states work correctly

## Monitoring

### Key Metrics
- Total tags created
- Average tags per section
- Most popular tags
- Tag search usage
- Discovery page traffic
- Tag click-through rate

### Database Queries
```sql
-- Most popular tags
SELECT name, usage_count FROM tags 
ORDER BY usage_count DESC LIMIT 20;

-- Sections without tags
SELECT COUNT(*) FROM sections 
WHERE published = TRUE 
AND id NOT IN (SELECT section_id FROM section_tags);

-- Tag growth over time
SELECT DATE(created_at), COUNT(*) 
FROM tags 
GROUP BY DATE(created_at) 
ORDER BY DATE(created_at) DESC;
```

## Troubleshooting

### Tags not showing up
- Check RLS policies are enabled
- Verify section is published
- Check section_tags junction table

### Suggestions not working
- Verify section has content (blocks)
- Check tag suggestion logic
- Review console for errors

### Discovery page empty
- Verify tags exist with published sections
- Check tag slug matches URL
- Review database queries

## Resources

- [Pinterest SEO Strategy](https://ahrefs.com/blog/pinterest-seo/)
- [Programmatic SEO Guide](https://ahrefs.com/blog/programmatic-seo/)
- [Tag System Design](https://stackoverflow.com/questions/20856/algorithm-for-extracting-tags-from-a-text)

## Files Changed

### New Files
- `db/migrations/013_tags_system.sql`
- `src/shared/lib/tagSuggestions.ts`
- `src/shared/components/TagInput.tsx`
- `src/app/api/tags/route.ts`
- `src/app/api/tags/popular/route.ts`
- `src/app/api/sections/[id]/tags/route.ts`
- `src/app/(public)/discover/page.tsx`
- `src/app/(public)/discover/[tag]/page.tsx`
- `docs/features/TAGS_AND_DISCOVERY.md`

### Modified Files
- `src/shared/lib/types.ts` - Added Tag types
- `src/features/sections/components/PublishDialog.tsx` - Added tag selection
- `src/features/sections/components/BlockSectionEditor.tsx` - Pass section to dialog

## Next Steps

1. ✅ Run database migration
2. ✅ Test tag suggestions
3. ✅ Test publishing with tags
4. ✅ Test discovery pages
5. 🔲 Add tags to section display pages
6. 🔲 Add tag filtering to gallery
7. 🔲 Monitor tag usage and refine suggestions
8. 🔲 Consider Phase 2 (Cloudinary integration)
